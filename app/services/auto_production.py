"""투입된 LOT의 공정실적을 자동으로 처리하는 백그라운드 작업.

- '시작' 작업은 이전 공정이 끝나고 사용할 설비가 있으면 바로 처리한다.
- '완료' 작업은 직전 실적 이후 설정한 최소~최대 시간(분) 사이의 임의 시간이 지나면 처리한다.
- 불량코드가 등록된 공정의 '완료' 작업에서는 설정한 불량율에 따라 불량을 임의로 발생시킨다.
- 설정한 간격마다 설비 1대를 임의로 고장(중지)내고, 복구 시간이 지나면 해제한다.
- 실적과 설비 중지/해제는 수동 처리와 같은 mes_service 함수를 사용한다.

실행 상태와 설정은 서버 메모리에만 있으며, 서버가 다시 시작되면 항상 중지 상태가 된다.
"""
from collections import Counter, deque
from datetime import datetime, timedelta
import logging
import random
import threading
import time

from fastapi import HTTPException
from sqlalchemy import and_
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import SessionLocal
from app.models.mes_models import Lot, Machine, MachineStop, Process, ProcessResult, RoutingProcess, SpecResult
from app.schemas.mes_schemas import (
    AutoProductionStartRequest,
    DefectEntry,
    LotProcessRunRequest,
    MachineReleaseRequest,
    MachineStopRequest,
    SpecEntry,
    SpecResultSaveRequest,
)
from app.services import mes_service

logger = logging.getLogger(__name__)

EVENT_USER = "AUTO"
ACTIVE_STATUSES = ("생성", "진행")
TICK_SECONDS = 5
ERROR_RETRY_SECONDS = 60
FAILURE_REASONS = ("센서 이상 감지", "모터 과부하 발생", "공압 저하로 정지", "이송부 걸림 발생", "제어기 통신 오류")
REPAIR_REASONS = ("부품 교체 후 정상 가동", "점검 및 재설정 완료", "이물질 제거 후 재가동")


def _random_seconds(min_minutes: float, max_minutes: float) -> float:
    """최소~최대 사이의 임의 시간(초).

    점검 주기만큼 늦게 처리될 수 있으므로 상한에서 미리 빼서 최대 시간을 넘지 않게 한다.
    """
    low = min_minutes * 60
    return random.uniform(low, max(low, max_minutes * 60 - TICK_SECONDS))


class AutoProduction:
    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._tick_lock = threading.Lock()  # 중지 직후 재시작해도 두 스레드가 동시에 처리하지 않게 한다.
        self._stop_event: threading.Event | None = None
        self._thread: threading.Thread | None = None
        self.settings = AutoProductionStartRequest()
        self._delays: dict[tuple[str, int], timedelta] = {}
        self._errors: dict[tuple[str, int], tuple[float, str]] = {}
        self._history: deque[dict] = deque(maxlen=100)
        self._started_at: datetime | None = None
        self._processed_count = 0
        self._completed_lots = 0
        self._defect_qty = 0
        self._failure_count = 0
        self._next_failure = 0.0  # time.monotonic() 기준
        self._repair_delays: dict[int, timedelta] = {}  # StopID별 복구 소요시간
        self._last_error = ""

    # ---------- 제어 ----------
    def start(self, settings_: AutoProductionStartRequest) -> None:
        """자동 처리를 시작한다. 이미 실행 중이면 설정만 변경한다."""
        with self._lock:
            old, self.settings = self.settings, settings_
            running = self._stop_event is not None

            def changed(*names: str) -> bool:
                return not running or any(getattr(old, n) != getattr(settings_, n) for n in names)

            if changed("MinMinutes", "MaxMinutes"):
                self._delays.clear()
            if changed("RepairMinMinutes", "RepairMaxMinutes"):
                self._repair_delays.clear()
            if changed("FailureEnabled", "FailureMinMinutes", "FailureMaxMinutes"):
                self._schedule_failure()
            if running:
                return
            self._errors.clear()
            self._processed_count = 0
            self._completed_lots = 0
            self._defect_qty = 0
            self._failure_count = 0
            self._last_error = ""
            self._started_at = datetime.now()
            self._stop_event = threading.Event()
            self._thread = threading.Thread(
                target=self._run, args=(self._stop_event,), name="auto-production", daemon=True
            )
            self._thread.start()

    def stop(self, wait: bool = False) -> None:
        with self._lock:
            thread = self._thread
            if self._stop_event is not None:
                self._stop_event.set()
            self._stop_event = None
            self._thread = None
        if wait and thread is not None:
            thread.join(timeout=15)

    def _run(self, stop_event: threading.Event) -> None:
        while not stop_event.is_set():
            errors = []
            with self._tick_lock:
                for job in (self._tick_machines, self._tick):
                    try:
                        job(stop_event)
                    except Exception as exc:  # DB 일시 장애 등으로 작업 전체가 죽지 않게 한다.
                        logger.exception("자동 생산 처리 오류")
                        errors.append(_error_text(exc))
            with self._lock:
                self._last_error = " / ".join(errors)
            stop_event.wait(TICK_SECONDS)
        # 자동으로 낸 고장을 남겨 두면 설비가 계속 멈춰 있으므로 모두 해제하고 끝낸다.
        with self._tick_lock:
            try:
                self._release_failures(release_all=True)
            except Exception:
                logger.exception("자동 고장 설비 해제 오류 (다음 시작 시 다시 해제)")

    # ---------- 설비 고장 ----------
    def _schedule_failure(self) -> None:
        self._next_failure = time.monotonic() + _random_seconds(
            self.settings.FailureMinMinutes, self.settings.FailureMaxMinutes
        )

    def _open_failures(self, db: Session) -> list[tuple[MachineStop, datetime]]:
        """자동으로 발생시켜 아직 해제되지 않은 고장과 해제 예정 시각.

        DB를 기준으로 찾으므로 서버가 비정상 종료되어 남은 고장도 다음 시작 때 이어서 해제된다.
        """
        stops = (
            db.query(MachineStop)
            .filter(MachineStop.Status == "STOP", MachineStop.StopWorker == EVENT_USER)
            .order_by(MachineStop.StopID.asc())
            .all()
        )
        with self._lock:
            self._repair_delays = {s.StopID: self._repair_delays.get(s.StopID) or timedelta(seconds=_random_seconds(
                self.settings.RepairMinMinutes, self.settings.RepairMaxMinutes
            )) for s in stops}
            return [(s, s.StopTime + self._repair_delays[s.StopID]) for s in stops]

    def _release_failures(self, release_all: bool = False) -> None:
        with SessionLocal() as db:
            now = mes_service.current_time(db)
            stop_ids = [s.StopID for s, due in self._open_failures(db) if release_all or due <= now]
        for stop_id in stop_ids:
            with SessionLocal() as db:
                mes_service.release_machine(db, MachineReleaseRequest(
                    StopID=stop_id, ReleaseReason=random.choice(REPAIR_REASONS), EventUser=EVENT_USER,
                ))

    def _tick_machines(self, _stop_event: threading.Event) -> None:
        self._release_failures()
        with self._lock:
            if not self.settings.FailureEnabled or time.monotonic() < self._next_failure:
                return
            self._schedule_failure()
        with SessionLocal() as db:
            codes = [code for (code,) in db.query(Machine.Machine).filter(Machine.Status != "STOP")]
            if not codes:
                return
            mes_service.stop_machine(db, MachineStopRequest(
                Machine=random.choice(codes), StopCode="설비고장",
                StopReason=random.choice(FAILURE_REASONS), EventUser=EVENT_USER,
            ))
        with self._lock:
            self._failure_count += 1

    # ---------- 처리 ----------
    def _delay_for(self, key: tuple[str, int]) -> timedelta:
        with self._lock:
            if key not in self._delays:
                self._delays[key] = timedelta(
                    seconds=_random_seconds(self.settings.MinMinutes, self.settings.MaxMinutes)
                )
            return self._delays[key]

    def _plan(self, db: Session, running: bool) -> list[dict]:
        """진행 대상 LOT별로 다음에 처리할 작업과 현재 상태를 계산한다."""
        now = mes_service.current_time(db)
        routing = {r.RoutingNo: r for r in db.query(RoutingProcess).all()}
        processes = {p.Process: p for p in db.query(Process).all()}
        machines = db.query(Machine).order_by(Machine.Machine.asc()).all()
        machine_status = {m.Machine: m.Status for m in machines}
        rows = (
            db.query(Lot, ProcessResult)
            .outerjoin(ProcessResult, and_(ProcessResult.Lot == Lot.Lot, ProcessResult.Seq == Lot.Seq - 1))
            .filter(Lot.LotStatus.in_(ACTIVE_STATUSES))
            .order_by(Lot.PrevProcessTime.asc(), Lot.Lot.asc())
            .all()
        )

        # 시작만 처리되고 완료되지 않은 LOT가 점유 중인 설비
        started: dict[str, str] = {}
        for lot, prev in rows:
            step = routing.get(lot.RoutingNo)
            if step and prev and step.Work == "완료" and prev.Work == "시작" and prev.Process == step.Process:
                started[lot.Lot] = prev.Machine or ""
        busy = {code for code in started.values() if code}

        plans = []
        for lot, _prev in rows:
            key = (lot.Lot, lot.Seq)
            step = routing.get(lot.RoutingNo)
            process = processes.get(step.Process) if step else None
            plan = {
                "Lot": lot.Lot,
                "Seq": lot.Seq,
                "Management": lot.Management,
                "LotStatus": lot.LotStatus,
                "CurrentQty": lot.CurrentQty,
                "RoutingNo": lot.RoutingNo,
                "Process": step.Process if step else None,
                "ProcessName": process.Name if process else "-",
                "ProcessType": process.Type if process else "",
                "Work": step.Work if step else "-",
                "Machine": "",
                "PrevProcessTime": lot.PrevProcessTime.isoformat(),
                "DueTime": None,
                "RemainSeconds": None,
                "State": "대기",
                "Message": "",
            }
            plans.append(plan)

            if not step or not process:
                plan.update(State="오류", Message=f"라우팅 또는 공정 정보가 없습니다. [RoutingNo = {lot.RoutingNo}]")
                continue

            if process.MachineFlag == "Y":
                if lot.Lot in started and started[lot.Lot]:
                    plan["Machine"] = started[lot.Lot]
                    if machine_status.get(plan["Machine"]) == "STOP":
                        plan.update(State="설비대기", Message=f"작업 중인 설비 {plan['Machine']}가 중지 상태입니다.")
                        continue
                else:
                    candidates = [
                        m.Machine for m in machines
                        if (m.Factory, m.Line, m.Process) == (lot.Factory, lot.Line, step.Process)
                    ]
                    available = [c for c in candidates if machine_status[c] != "STOP" and c not in busy]
                    if available:
                        plan["Machine"] = available[0]
                    elif candidates:
                        plan.update(State="설비대기", Message="사용 가능한 설비가 없습니다. (작업 중 또는 중지)")
                        continue
                    elif settings.DB_TYPE == "mssql":
                        plan.update(State="오류", Message=f"라인 {lot.Line}에 {process.Name} 공정 설비가 없습니다.")
                        continue
                    # SQLite 데모는 설비가 없어도 공백으로 처리할 수 있다.

            if not running:
                continue

            if step.Work == "시작" and plan["Machine"]:
                busy.add(plan["Machine"])

            with self._lock:
                error = self._errors.get(key)
            if error and time.monotonic() < error[0]:
                plan.update(State="오류", Message=error[1])
                continue

            due = lot.PrevProcessTime + (self._delay_for(key) if step.Work != "시작" else timedelta())
            remain = (due - now).total_seconds()
            plan["DueTime"] = due.isoformat()
            plan["RemainSeconds"] = max(int(remain), 0)
            plan["State"] = "진행중" if remain > 0 else "처리예정"

        if running:
            keys = {(p["Lot"], p["Seq"]) for p in plans}
            with self._lock:
                self._delays = {k: v for k, v in self._delays.items() if k in keys}
                self._errors = {k: v for k, v in self._errors.items() if k in keys}
        return plans

    def _tick(self, stop_event: threading.Event) -> None:
        with SessionLocal() as db:
            plans = self._plan(db, running=True)
        for plan in plans:
            if stop_event.is_set():
                return
            if plan["State"] != "처리예정":
                continue
            try:
                with SessionLocal() as db:
                    lot = self._process(db, plan)
                if lot is None:
                    continue
                ok, message = True, ""
            except Exception as exc:
                lot, ok, message = None, False, _error_text(exc)
            with self._lock:
                if ok:
                    self._processed_count += 1
                    self._completed_lots += lot["Finished"]
                    self._defect_qty += lot["DefectQty"]
                else:
                    self._errors[(plan["Lot"], plan["Seq"])] = (time.monotonic() + ERROR_RETRY_SECONDS, message)
                self._history.appendleft({
                    **{k: plan[k] for k in ("Lot", "Seq", "Management", "Process", "ProcessName", "Work", "Machine")},
                    "Time": lot["Time"] if ok else datetime.now().isoformat(),
                    "ElapsedSeconds": lot["ElapsedSeconds"] if ok else None,
                    "DefectQty": lot["DefectQty"] if ok else None,
                    "Ok": ok,
                    "Message": message,
                })

    def _process(self, db: Session, plan: dict) -> dict | None:
        """계획한 작업 1건을 처리한다. 그사이 LOT가 변경되었으면 건너뛰고 None을 반환한다."""
        def read_lot() -> Lot | None:
            db.expire_all()
            return db.query(Lot).filter(Lot.Lot == plan["Lot"]).first()

        lot = read_lot()
        if (
            lot is None
            or (lot.Seq, lot.RoutingNo) != (plan["Seq"], plan["RoutingNo"])
            or lot.LotStatus not in ACTIVE_STATUSES
        ):
            return None
        prev_time = lot.PrevProcessTime

        if plan["ProcessType"] == "검사공정":
            self._save_inspection(db, plan)

        defects = self._make_defects(db, plan, lot.CurrentQty) if plan["Work"] == "완료" else []
        mes_service.run_lot_process(db, LotProcessRunRequest(
            Lot=plan["Lot"], RoutingNo=plan["RoutingNo"], Machine=plan["Machine"],
            Defects=defects, EventUser=EVENT_USER,
        ))

        lot = read_lot()
        if lot is None or (lot.Seq == plan["Seq"] and lot.LotStatus in ACTIVE_STATUSES):
            raise RuntimeError("실적 처리 후에도 LOT가 다음 공정으로 이동하지 않았습니다.")
        return {
            "Time": lot.PrevProcessTime.isoformat(),
            "ElapsedSeconds": int((lot.PrevProcessTime - prev_time).total_seconds()),
            "Finished": lot.RoutingNo == 99999,
            "DefectQty": sum(d.Qty for d in defects),
        }

    def _make_defects(self, db: Session, plan: dict, quantity: int) -> list[DefectEntry]:
        """제품마다 설정 확률로 불량을 정하고, 공정에 등록된 불량코드에 임의로 나눈다."""
        rate = self.settings.DefectRate / 100
        codes = [d["Defect"] for d in mes_service.list_defects(db, plan["Process"])] if rate > 0 else []
        if not codes:
            return []
        counts = Counter(random.choice(codes) for _ in range(quantity) if random.random() < rate)
        return [DefectEntry(Defect=code, Qty=qty) for code, qty in counts.items()]

    @staticmethod
    def _save_inspection(db: Session, plan: dict) -> None:
        """검사실적이 없는 사양에 합격(OK) 값을 입력한다. 이미 입력된 검사실적은 바꾸지 않는다."""
        saved = {
            row.Spec for row in
            db.query(SpecResult.Spec).filter(SpecResult.Lot == plan["Lot"], SpecResult.Seq == plan["Seq"])
        }
        entries = [
            SpecEntry(Spec=spec["Spec"], Result=passing_value(spec), Judgment="OK")
            for spec in mes_service.list_management_specs(db, plan["Management"], plan["Process"])
            if spec["Spec"] not in saved
        ]
        if entries:
            mes_service.save_spec_results(db, SpecResultSaveRequest(
                Lot=plan["Lot"], Seq=plan["Seq"], Specs=entries, EventUser=EVENT_USER,
            ))

    # ---------- 조회 ----------
    def status(self, db: Session) -> dict:
        with self._lock:
            running = self._stop_event is not None
        targets = self._plan(db, running)
        now = mes_service.current_time(db)
        machine_names = dict(db.query(Machine.Machine, Machine.Name).all())
        failures = [
            {
                "Machine": stop.Machine,
                "MachineName": machine_names.get(stop.Machine, stop.Machine),
                "StopReason": stop.StopReason,
                "StopTime": stop.StopTime.isoformat(),
                "DueTime": due.isoformat() if running else None,
                "RemainSeconds": max(int((due - now).total_seconds()), 0) if running else None,
            }
            for stop, due in self._open_failures(db)
        ]
        with self._lock:
            return {
                "Running": running,
                "Settings": self.settings.model_dump(),
                "DefectQty": self._defect_qty,
                "FailureCount": self._failure_count,
                "NextFailureSeconds": (
                    max(int(self._next_failure - time.monotonic()), 0)
                    if running and self.settings.FailureEnabled else None
                ),
                "Failures": failures,
                "StartedAt": self._started_at.isoformat() if self._started_at else None,
                "ProcessedCount": self._processed_count,
                "CompletedLots": self._completed_lots,
                "LastError": self._last_error,
                "Targets": targets,
                "History": list(self._history),
            }


def _error_text(exc: Exception) -> str:
    return str(exc.detail if isinstance(exc, HTTPException) else exc)[:500]


def _format_number(number: float) -> str:
    return f"{number:.3f}".rstrip("0").rstrip(".")


def passing_value(spec: dict) -> str:
    """사양 기준(ManagementSpec)을 만족하는 검사 결과값을 만든다."""
    value = str(spec["Value"] or "").strip()
    has_value = bool(value) and value.upper() != "XXX"
    if spec["SpecType"] == "숫자":
        low, high = spec["Min"], spec["Max"]
        if high > low:
            # 기준의 중앙 부근 값. Min/Max가 소수 3자리이므로 반올림해도 범위를 벗어나지 않는다.
            return _format_number(low + (high - low) * random.uniform(0.3, 0.7))
        return value if has_value else _format_number(low)
    if has_value:
        return value
    options = [item.strip() for item in str(spec["COMBO"] or "").split(",") if item.strip() and item.strip() != "없음"]
    return options[0] if options else "OK"


auto_production = AutoProduction()

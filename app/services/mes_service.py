"""MESDB 핵심 비즈니스 로직 서비스 (MSSQL 저장프로시저 연동 + SQLite 데모 호환)."""
from datetime import datetime, date, timedelta
from fastapi import HTTPException
from sqlalchemy import func, or_, text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.mes_models import (
    Alarm,
    BillOfMaterial,
    Code,
    Defect,
    DefectResult,
    Employee,
    Factory,
    InputPlan,
    LastSerial,
    Line,
    Lot,
    LotStop,
    Machine,
    MachineStop,
    Management,
    ManagementSpec,
    Material,
    MaterialInventory,
    MaterialMove,
    Process,
    ProcessResult,
    Routing,
    RoutingProcess,
    Spec,
    SpecResult,
    WhereHouse,
)
from app.schemas.mes_schemas import (
    AlarmSaveRequest,
    BomSaveRequest,
    DefectSaveRequest,
    FactorySaveRequest,
    LineSaveRequest,
    InputPlanSaveRequest,
    LotCreateRequest,
    LotProcessRunRequest,
    LotReleaseRequest,
    LotStopRequest,
    MachineReleaseRequest,
    MachineSaveRequest,
    MachineStopRequest,
    ManagementSaveRequest,
    ManagementSpecSaveRequest,
    MaterialSaveRequest,
    RoutingSaveRequest,
    MaterialInventorySaveRequest,
    MaterialMoveExecuteRequest,
    MaterialReceiptRequest,
    ProcessSaveRequest,
    RoutingProcessSaveRequest,
    SpecSaveRequest,
    WhereHouseSaveRequest,
    SpecResultSaveRequest,
)


def _is_mssql() -> bool:
    return settings.DB_TYPE == "mssql"


def current_time(db: Session) -> datetime:
    """현재시간. MSSQL은 SP가 기록에 사용하는 DB 서버의 시계(GETDATE)를 따른다."""
    return db.execute(text("SELECT GETDATE()")).scalar() if _is_mssql() else datetime.now()


def _exec_sp(db: Session, sql: str, params: dict) -> None:
    try:
        db.execute(text(sql), params)
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# ---------- 조회 유틸 ----------
def get_dashboard_summary(db: Session) -> dict:
    plans = db.query(InputPlan).all()
    lots = db.query(Lot).all()
    machines = db.query(Machine).all()

    plan_total = sum(p.PlanQty for p in plans)
    input_result_total = sum(p.ResultQty for p in plans)
    lot_input_total = sum(l.InputQty for l in lots)
    lot_defect_total = sum(l.DefectQty for l in lots)
    lot_good_total = max(lot_input_total - lot_defect_total, 0)

    attainment_rate = round((input_result_total / plan_total) * 100, 1) if plan_total > 0 else 0.0
    fpy_rate = round((lot_good_total / lot_input_total) * 100, 1) if lot_input_total > 0 else 100.0

    machine_counts = {"RUN": 0, "WAIT": 0, "STOP": 0}
    for m in machines:
        machine_counts[m.Status] = machine_counts.get(m.Status, 0) + 1
    m_total = len(machines)
    utilization_rate = round((machine_counts.get("RUN", 0) / m_total) * 100, 1) if m_total > 0 else 0.0

    active_lots = sum(1 for l in lots if l.LotStatus in ("생성", "진행"))
    stopped_lots = sum(1 for l in lots if l.LotStatus == "중지")

    # 공장별 설비 상태 집계
    factories = {f.Factory: f.Name for f in db.query(Factory).all()}
    factory_map: dict[int, dict] = {}
    for m in machines:
        fid = m.Factory
        if fid not in factory_map:
            factory_map[fid] = {
                "factory": fid,
                "name": factories.get(fid, f"공장 {fid}"),
                "run": 0,
                "wait": 0,
                "stop": 0,
                "total": 0,
            }
        factory_map[fid]["total"] += 1
        key = m.Status.lower()
        if key in factory_map[fid]:
            factory_map[fid][key] += 1

    # 불량코드별 집계
    defect_rows = (
        db.query(Defect.Name, func.coalesce(func.sum(DefectResult.Qty), 0).label("qty"))
        .join(DefectResult, DefectResult.Defect == Defect.Defect)
        .group_by(Defect.Name)
        .order_by(func.sum(DefectResult.Qty).desc())
        .limit(6)
        .all()
    )

    # 최근 LOT
    mgmts = {m.Management: m.Name for m in db.query(Management).all()}
    rps = {r.RoutingNo: r for r in db.query(RoutingProcess).all()}
    procs = {p.Process: p.Name for p in db.query(Process).all()}

    recent_lots = (
        db.query(Lot)
        .order_by(Lot.EventTime.desc())
        .limit(8)
        .all()
    )
    lot_items = []
    for l in recent_lots:
        rp = rps.get(l.RoutingNo)
        proc_name = procs.get(rp.Process, "-") if rp else ("완료" if l.RoutingNo == 99999 else "-")
        lot_items.append({
            "Lot": l.Lot,
            "Management": l.Management,
            "ManagementName": mgmts.get(l.Management, l.Management),
            "LotStatus": l.LotStatus,
            "CurrentProcess": proc_name,
            "Work": rp.Work if rp else "-",
            "CurrentQty": l.CurrentQty,
            "DefectQty": l.DefectQty,
            "EventTime": l.EventTime.isoformat() if l.EventTime else None,
        })

    # 최근 공정실적
    recent_results = (
        db.query(ProcessResult)
        .order_by(ProcessResult.FinishTime.desc())
        .limit(8)
        .all()
    )
    result_items = [
        {
            "Lot": r.Lot,
            "Seq": r.Seq,
            "ProcessName": procs.get(r.Process, str(r.Process)),
            "Work": r.Work,
            "Machine": r.Machine or "-",
            "ResultQty": r.ResultQty,
            "DefectQty": r.DefectQty,
            "FinishTime": r.FinishTime.isoformat() if r.FinishTime else None,
            "EventUser": r.EventUser,
        }
        for r in recent_results
    ]

    daily_end_date = date.today()
    daily_start_time = datetime.combine(daily_end_date - timedelta(days=13), datetime.min.time())
    daily_end_time = datetime.combine(daily_end_date + timedelta(days=1), datetime.min.time())
    daily_lots = (
        db.query(Lot.Management, Lot.InputQty, Lot.EventTime)
        .filter(Lot.EventTime >= daily_start_time, Lot.EventTime < daily_end_time)
        .all()
    )
    daily_dates = [  # 최근 일자가 먼저 오는 역순
        (daily_end_date - timedelta(days=offset)).isoformat()
        for offset in range(14)
    ]
    daily_quantities: dict[str, dict[str, int]] = {}
    for lot_management, input_qty, event_time in daily_lots:
        if not event_time:
            continue
        day_key = event_time.date().isoformat()
        daily_quantities.setdefault(lot_management, {})[day_key] = (
            daily_quantities.get(lot_management, {}).get(day_key, 0) + int(input_qty or 0)
        )
    daily_input_stats = {
        "dates": daily_dates,
        "series": [
            {
                "management": management,
                "name": mgmts.get(management, management),
                "data": [daily_quantities[management].get(day_key, 0) for day_key in daily_dates],
            }
            for management in sorted(
                daily_quantities,
                key=lambda code: (-sum(daily_quantities[code].values()), code),
            )
        ],
    }

    daily_process_rows = (
        db.query(ProcessResult.Process, ProcessResult.ResultQty, ProcessResult.DefectQty, ProcessResult.FinishTime)
        .filter(ProcessResult.FinishTime >= daily_start_time, ProcessResult.FinishTime < daily_end_time)
        .all()
    )
    daily_process_quantities: dict[int, dict[str, dict[str, int]]] = {}
    for process_code, good_qty, defect_qty, finish_time in daily_process_rows:
        if not finish_time:
            continue
        day_key = finish_time.date().isoformat()
        process_days = daily_process_quantities.setdefault(process_code, {})
        day_totals = process_days.setdefault(day_key, {"good": 0, "defect": 0})
        day_totals["good"] += int(good_qty or 0)
        day_totals["defect"] += int(defect_qty or 0)
    daily_process_stats = {
        "dates": daily_dates,
        "series": [
            {
                "process": process_code,
                "name": procs.get(process_code, str(process_code)),
                "good": [daily_process_quantities[process_code].get(day_key, {}).get("good", 0) for day_key in daily_dates],
                "defect": [daily_process_quantities[process_code].get(day_key, {}).get("defect", 0) for day_key in daily_dates],
                "data": [
                    sum(daily_process_quantities[process_code].get(day_key, {}).values())
                    for day_key in daily_dates
                ],
            }
            for process_code in sorted(
                daily_process_quantities,
                key=lambda code: (
                    -sum(sum(day.values()) for day in daily_process_quantities[code].values()),
                    code,
                ),
            )
        ],
    }

    return {
        "kpi": {
            "plan_total": plan_total,
            "input_result_total": input_result_total,
            "attainment_rate": attainment_rate,
            "lot_input_total": lot_input_total,
            "lot_defect_total": lot_defect_total,
            "fpy_rate": fpy_rate,
            "active_lots": active_lots,
            "stopped_lots": stopped_lots,
            "total_lots": len(lots),
            "utilization_rate": utilization_rate,
            "machine_counts": machine_counts,
            "machine_total": m_total,
        },
        "factory_stats": list(factory_map.values()),
        "defect_stats": [{"name": r.Name, "qty": int(r.qty)} for r in defect_rows if r.qty > 0],
        "daily_input_stats": daily_input_stats,
        "daily_process_stats": daily_process_stats,
        "recent_lots": lot_items,
        "recent_results": result_items,
    }


def get_defect_rates(
    db: Session,
    start_date: str | None = None,
    end_date: str | None = None,
    factory: int | None = None,
    line: int | None = None,
    process: int | None = None,
    management: str | None = None,
) -> dict:
    """기간별 공장별·라인별·공정별·관리번호별 불량율 집계 (완료 실적 Work='완료' 기준)."""
    def _parse_date(val: str | None, fallback: date) -> date:
        if not val:
            return fallback
        try:
            return date.fromisoformat(val.strip()[:10])
        except ValueError:
            raise HTTPException(status_code=400, detail=f"올바르지 않은 날짜 형식입니다: {val} (YYYY-MM-DD)")

    today = date.today()
    s_date = _parse_date(start_date, today - timedelta(days=29)) if start_date else None
    e_date = _parse_date(end_date, today) if end_date else None
    if s_date and e_date and s_date > e_date:
        raise HTTPException(status_code=400, detail="시작일이 종료일보다 클 수 없습니다.")

    factories = {f.Factory: f.Name for f in db.query(Factory).all()}
    lines = {ln.Line: (ln.Factory, ln.Name) for ln in db.query(Line).all()}
    procs = {p.Process: (p.Name, p.Type) for p in db.query(Process).all()}
    managements = {m.Management: m.Name for m in db.query(Management.Management, Management.Name).all()}

    q = (
        db.query(
            ProcessResult.Lot,
            ProcessResult.Process,
            ProcessResult.InputQty,
            ProcessResult.DefectQty,
            ProcessResult.ResultQty,
            ProcessResult.FinishTime,
            Lot.Factory,
            Lot.Line,
            Lot.Management,
        )
        .join(Lot, ProcessResult.Lot == Lot.Lot)
        .filter(ProcessResult.Work == "완료")
    )
    if s_date:
        q = q.filter(ProcessResult.FinishTime >= datetime.combine(s_date, datetime.min.time()))
    if e_date:
        q = q.filter(ProcessResult.FinishTime < datetime.combine(e_date + timedelta(days=1), datetime.min.time()))
    if factory is not None:
        q = q.filter(Lot.Factory == factory)
    if line is not None:
        q = q.filter(Lot.Line == line)
    if process is not None:
        q = q.filter(ProcessResult.Process == process)
    if management:
        q = q.filter(Lot.Management == management)

    rows = q.all()

    def _new_bucket() -> dict:
        return {"lots": set(), "input": 0, "defect": 0, "good": 0, "records": 0}

    def _calc_rate(defect: int, inp: int) -> float:
        return round((defect / inp) * 100.0, 2) if inp > 0 else 0.0

    total_lots: set[str] = set()
    total_input = 0
    total_defect = 0
    total_good = 0
    by_factory: dict[int, dict] = {}
    by_line: dict[tuple[int, int], dict] = {}
    by_process: dict[int, dict] = {}
    by_management: dict[str, dict] = {}

    for lot_id, proc_code, inp_qty, def_qty, res_qty, _finish_time, fac_code, line_code, mgmt_code in rows:
        inp = int(inp_qty or 0)
        dft = int(def_qty or 0)
        good = int(res_qty if res_qty is not None else max(inp - dft, 0))

        total_lots.add(lot_id)
        total_input += inp
        total_defect += dft
        total_good += good

        fb = by_factory.setdefault(fac_code, _new_bucket())
        fb["lots"].add(lot_id)
        fb["input"] += inp
        fb["defect"] += dft
        fb["good"] += good
        fb["records"] += 1

        lb = by_line.setdefault((fac_code, line_code), _new_bucket())
        lb["lots"].add(lot_id)
        lb["input"] += inp
        lb["defect"] += dft
        lb["good"] += good
        lb["records"] += 1

        pb = by_process.setdefault(proc_code, _new_bucket())
        pb["lots"].add(lot_id)
        pb["input"] += inp
        pb["defect"] += dft
        pb["good"] += good
        pb["records"] += 1

        mb = by_management.setdefault(mgmt_code, _new_bucket())
        mb["lots"].add(lot_id)
        mb["input"] += inp
        mb["defect"] += dft
        mb["good"] += good
        mb["records"] += 1

    factory_list = [
        {
            "Factory": code,
            "FactoryName": factories.get(code, f"공장 {code}"),
            "Records": b["records"],
            "LotCount": len(b["lots"]),
            "InputQty": b["input"],
            "DefectQty": b["defect"],
            "GoodQty": b["good"],
            "DefectRate": _calc_rate(b["defect"], b["input"]),
        }
        for code, b in by_factory.items()
    ]
    factory_list.sort(key=lambda x: (-x["DefectRate"], -x["DefectQty"], x["Factory"]))

    line_list = [
        {
            "Factory": fac_code,
            "FactoryName": factories.get(fac_code, f"공장 {fac_code}"),
            "Line": line_code,
            "LineName": lines.get(line_code, (fac_code, f"라인 {line_code}"))[1],
            "Records": b["records"],
            "LotCount": len(b["lots"]),
            "InputQty": b["input"],
            "DefectQty": b["defect"],
            "GoodQty": b["good"],
            "DefectRate": _calc_rate(b["defect"], b["input"]),
        }
        for (fac_code, line_code), b in by_line.items()
    ]
    line_list.sort(key=lambda x: (-x["DefectRate"], -x["DefectQty"], x["Factory"], x["Line"]))

    process_list = [
        {
            "Process": proc_code,
            "ProcessName": procs.get(proc_code, (f"공정 {proc_code}", ""))[0],
            "ProcessType": procs.get(proc_code, (f"공정 {proc_code}", ""))[1],
            "Records": b["records"],
            "LotCount": len(b["lots"]),
            "InputQty": b["input"],
            "DefectQty": b["defect"],
            "GoodQty": b["good"],
            "DefectRate": _calc_rate(b["defect"], b["input"]),
        }
        for proc_code, b in by_process.items()
    ]
    process_list.sort(key=lambda x: (-x["DefectRate"], -x["DefectQty"], x["Process"]))

    management_list = [
        {
            "Management": code,
            "ManagementName": managements.get(code, code),
            "Records": b["records"],
            "LotCount": len(b["lots"]),
            "InputQty": b["input"],
            "DefectQty": b["defect"],
            "GoodQty": b["good"],
            "DefectRate": _calc_rate(b["defect"], b["input"]),
        }
        for code, b in by_management.items()
    ]
    management_list.sort(key=lambda x: (-x["DefectRate"], -x["DefectQty"], x["Management"]))

    return {
        "start_date": s_date.isoformat() if s_date else "",
        "end_date": e_date.isoformat() if e_date else "",
        "summary": {
            "total_records": len(rows),
            "total_lots": len(total_lots),
            "input_qty": total_input,
            "defect_qty": total_defect,
            "good_qty": total_good,
            "defect_rate": _calc_rate(total_defect, total_input),
        },
        "by_factory": factory_list,
        "by_line": line_list,
        "by_process": process_list,
        "by_management": management_list,
    }


def list_input_plans(db: Session, start_date: str | None = None, end_date: str | None = None) -> list[dict]:
    query = db.query(InputPlan)
    if start_date:
        query = query.filter(InputPlan.PlanDate >= start_date)
    if end_date:
        query = query.filter(InputPlan.PlanDate <= end_date)
    rows = query.order_by(InputPlan.PlanID.desc()).all()
    mgmts = {m.Management: m for m in db.query(Management).all()}
    result = []
    for p in rows:
        m = mgmts.get(p.Management)
        result.append({
            "PlanID": p.PlanID,
            "PlanDate": p.PlanDate.isoformat() if p.PlanDate else "",
            "Management": p.Management,
            "ManagementName": m.Name if m else "",
            "LotSize": m.LotSize if m else 0,
            "Status": p.Status,
            "PlanQty": p.PlanQty,
            "ResultQty": p.ResultQty,
            "RemainQty": max(p.PlanQty - p.ResultQty, 0),
            "EventTime": p.EventTime.isoformat() if p.EventTime else None,
            "EventUser": p.EventUser,
        })
    return result


def save_input_plan(db: Session, payload: InputPlanSaveRequest) -> dict:
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.InputPlan_Save :PlanID, :PlanDate, :Management, :Status, :PlanQty, :ResultQty, :EventTime, :EventUser",
            {
                "PlanID": payload.PlanID,
                "PlanDate": payload.PlanDate.isoformat(),
                "Management": payload.Management,
                "Status": "계획수립",
                "PlanQty": payload.PlanQty,
                "ResultQty": 0,
                "EventTime": datetime.now(),
                "EventUser": payload.EventUser,
            },
        )
        return {"ok": True, "message": "투입계획이 저장되었습니다."}

    mgmt = db.query(Management).filter(Management.Management == payload.Management).first()
    if not mgmt:
        raise HTTPException(status_code=404, detail=f"관리번호가 존재하지 않습니다: {payload.Management}")

    now = datetime.now()
    existing = db.query(InputPlan).filter(InputPlan.PlanID == payload.PlanID).first() if payload.PlanID else None
    if not existing:
        plan = InputPlan(
            PlanDate=payload.PlanDate,
            Management=payload.Management,
            Status="계획수립",
            PlanQty=payload.PlanQty,
            ResultQty=0,
            EventTime=now,
            EventUser=payload.EventUser,
        )
        db.add(plan)
    else:
        existing.PlanQty = payload.PlanQty
        existing.Status = "생산완료" if existing.ResultQty >= payload.PlanQty else existing.Status
        existing.EventTime = now
        existing.EventUser = payload.EventUser
    db.commit()
    return {"ok": True, "message": "투입계획이 저장되었습니다."}


def create_lots(db: Session, payload: LotCreateRequest) -> dict:
    line = db.query(Line).filter(Line.Line == payload.Line).first()
    if not line:
        raise HTTPException(status_code=400, detail=f"라인코드가 없습니다. [Line = {payload.Line}]")
    if line.Factory != payload.Factory:
        raise HTTPException(status_code=400, detail=f"선택한 라인은 공장 {line.Factory} 소속입니다. [Line = {payload.Line}]")
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.Lot_Create :PlanID, :Factory, :Line, :MaxLotQty, :EventUser",
            {
                "PlanID": payload.PlanID,
                "Factory": payload.Factory,
                "Line": payload.Line,
                "MaxLotQty": payload.MaxLotQty,
                "EventUser": payload.EventUser,
            },
        )
        return {"ok": True, "message": "LOT 생성이 완료되었습니다."}

    # SQLite 데모 호환 로직
    plan = db.query(InputPlan).filter(InputPlan.PlanID == payload.PlanID).first()
    if not plan:
        raise HTTPException(status_code=404, detail=f"PlanID 없음: {payload.PlanID}")
    mgmt = db.query(Management).filter(Management.Management == plan.Management).first()
    if not mgmt:
        raise HTTPException(status_code=404, detail=f"관리번호 없음: {plan.Management}")

    rps = (
        db.query(RoutingProcess)
        .filter(RoutingProcess.Routing == mgmt.Routing)
        .order_by(RoutingProcess.RoutingNo.asc())
        .all()
    )
    if not rps:
        raise HTTPException(status_code=400, detail=f"라우팅 공정 없음: {mgmt.Routing}")

    remain = plan.PlanQty - plan.ResultQty
    if remain < 1:
        raise HTTPException(status_code=400, detail="투입 잔량이 부족합니다.")

    first_rp = rps[0]
    lead_time = max(r.PlanLeadTime for r in rps)
    now = datetime.now()
    ym = now.strftime("%Y%m")
    created_lots = []

    serial_row = (
        db.query(LastSerial)
        .filter(LastSerial.YearMonth == ym, LastSerial.SerialType == "LOTID")
        .first()
    )
    seq_no = serial_row.MaxSerial if serial_row else 0

    for _ in range(payload.MaxLotQty):
        if remain <= 0:
            break
        lot_qty = min(mgmt.LotSize, remain)
        seq_no += 1
        lot_id = f"L{ym[2:]}{seq_no:04d}"
        db.add(Lot(
            Lot=lot_id,
            Seq=1,
            Factory=payload.Factory,
            Line=payload.Line,
            Management=plan.Management,
            PlanID=plan.PlanID,
            RoutingNo=first_rp.RoutingNo,
            LotStatus="생성",
            StartTime=now,
            PlanTime=now + timedelta(minutes=lead_time),
            EndTime=datetime(1900, 1, 1),
            InputQty=lot_qty,
            DefectQty=0,
            CurrentQty=lot_qty,
            PrevProcessTime=now,
            EventTime=now,
            EventUser=payload.EventUser,
        ))
        remain -= lot_qty
        plan.ResultQty += lot_qty
        created_lots.append(lot_id)

    if serial_row:
        serial_row.MaxSerial = seq_no
        serial_row.EventTime = now
        serial_row.EventUser = payload.EventUser
    else:
        db.add(LastSerial(
            YearMonth=ym,
            SerialType="LOTID",
            MaxSerial=seq_no,
            EventTime=now,
            EventUser=payload.EventUser,
        ))

    plan.Status = "투입완료" if plan.ResultQty >= plan.PlanQty else "투입진행"
    plan.EventTime = now
    plan.EventUser = payload.EventUser
    db.commit()
    return {"ok": True, "created_lots": created_lots, "message": f"{len(created_lots)}건의 LOT가 생성되었습니다."}


def list_lots(
    db: Session,
    status: str | None = None,
    plan_id: int | None = None,
    factory: int | None = None,
    line: int | None = None,
) -> list[dict]:
    query = db.query(Lot)
    if status:
        query = query.filter(Lot.LotStatus == status)
    if plan_id:
        query = query.filter(Lot.PlanID == plan_id)
    if factory is not None:
        query = query.filter(Lot.Factory == factory)
    if line is not None:
        query = query.filter(Lot.Line == line)
    rows = query.order_by(Lot.EventTime.desc()).all()

    mgmts = {m.Management: m.Name for m in db.query(Management).all()}
    factories = {f.Factory: f.Name for f in db.query(Factory).all()}
    lines = {ln.Line: ln.Name for ln in db.query(Line).all()}
    rps = {r.RoutingNo: r for r in db.query(RoutingProcess).all()}
    procs = {p.Process: p for p in db.query(Process).all()}
    active_stops = {
        s.Lot: s for s in db.query(LotStop).filter(LotStop.Status == "중지").all()
    }

    result = []
    for l in rows:
        rp = rps.get(l.RoutingNo)
        proc = procs.get(rp.Process) if rp else None
        stop = active_stops.get(l.Lot)
        result.append({
            "Lot": l.Lot,
            "Seq": l.Seq,
            "PlanID": l.PlanID,
            "Factory": l.Factory,
            "FactoryName": factories.get(l.Factory, str(l.Factory)),
            "Line": l.Line,
            "LineName": lines.get(l.Line, str(l.Line)),
            "Management": l.Management,
            "ManagementName": mgmts.get(l.Management, ""),
            "RoutingNo": l.RoutingNo,
            "Process": proc.Process if proc else None,
            "ProcessName": proc.Name if proc else ("공정완료" if l.RoutingNo == 99999 else "-"),
            "ProcessType": proc.Type if proc else "-",
            "MachineFlag": proc.MachineFlag if proc else "N",
            "Work": rp.Work if rp else "-",
            "LotStatus": l.LotStatus,
            "ActiveStopID": stop.StopID if stop else None,
            "InputQty": l.InputQty,
            "DefectQty": l.DefectQty,
            "CurrentQty": l.CurrentQty,
            "StartTime": l.StartTime.isoformat() if l.StartTime else None,
            "PlanTime": l.PlanTime.isoformat() if l.PlanTime else None,
            "EventTime": l.EventTime.isoformat() if l.EventTime else None,
        })
    return result


def run_lot_process(db: Session, payload: LotProcessRunRequest) -> dict:
    defect_entries = [d for d in payload.Defects if d.Qty > 0]
    defect_total = sum(d.Qty for d in defect_entries)
    defect_info = ";".join(f"{d.Defect},{d.Qty}" for d in defect_entries)

    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.Lot_Process_Run :Lot, :RoutingNo, :Machine, :DefectQty, :DefectInfo, :EventUser",
            {
                "Lot": payload.Lot,
                "RoutingNo": payload.RoutingNo,
                "Machine": payload.Machine,
                "DefectQty": defect_total,
                "DefectInfo": defect_info,
                "EventUser": payload.EventUser,
            },
        )
        return {"ok": True, "message": f"LOT {payload.Lot} 공정실적이 처리되었습니다."}

    # SQLite 데모 호환 로직
    lot = db.query(Lot).filter(Lot.Lot == payload.Lot).first()
    if not lot:
        raise HTTPException(status_code=404, detail="LOT를 찾을 수 없습니다.")
    if lot.LotStatus not in ("생성", "진행"):
        raise HTTPException(status_code=400, detail=f"진행할 수 없는 LOT 상태입니다: {lot.LotStatus}")
    if defect_total > lot.CurrentQty:
        raise HTTPException(status_code=400, detail="불량 수량이 현재 수량을 초과합니다.")

    rp = db.query(RoutingProcess).filter(RoutingProcess.RoutingNo == payload.RoutingNo).first()
    if not rp:
        raise HTTPException(status_code=404, detail="RoutingNo를 찾을 수 없습니다.")
    proc = db.query(Process).filter(Process.Process == rp.Process).first()
    machine_code = payload.Machine if (proc and proc.MachineFlag == "Y") else ""

    now = datetime.now()
    for d in defect_entries:
        existing_dr = (
            db.query(DefectResult)
            .filter(DefectResult.Lot == lot.Lot, DefectResult.Seq == lot.Seq, DefectResult.Defect == d.Defect)
            .first()
        )
        if existing_dr:
            existing_dr.Qty += d.Qty
            existing_dr.EventTime = now
            existing_dr.EventUser = payload.EventUser
        else:
            db.add(DefectResult(
                Lot=lot.Lot,
                Seq=lot.Seq,
                Defect=d.Defect,
                Qty=d.Qty,
                EventTime=now,
                EventUser=payload.EventUser,
            ))

    repeat_seq = (
        db.query(func.coalesce(func.max(ProcessResult.RepeatSeq), 0))
        .filter(
            ProcessResult.Lot == lot.Lot,
            ProcessResult.Process == rp.Process,
            ProcessResult.Work == rp.Work,
        )
        .scalar()
        + 1
    )
    result_qty = lot.CurrentQty - defect_total
    db.add(ProcessResult(
        Lot=lot.Lot,
        Seq=lot.Seq,
        RoutingNo=rp.RoutingNo,
        Process=rp.Process,
        RepeatSeq=repeat_seq,
        Work=rp.Work,
        PlanTime=lot.StartTime + timedelta(minutes=rp.PlanLeadTime),
        InputTime=lot.PrevProcessTime,
        FinishTime=now,
        InputQty=lot.CurrentQty,
        DefectQty=defect_total,
        ResultQty=result_qty,
        Machine=machine_code,
        StopTime=0,
        EventTime=now,
        EventUser=payload.EventUser,
    ))

    if machine_code:
        machine = db.query(Machine).filter(Machine.Machine == machine_code).first()
        if machine:
            machine.Status = "RUN" if rp.Work == "시작" else "WAIT"
            machine.EventTime = now
            machine.EventUser = payload.EventUser

    lot.DefectQty += defect_total
    lot.CurrentQty = result_qty
    lot.PrevProcessTime = now
    lot.EventTime = now
    lot.EventUser = payload.EventUser

    if result_qty == 0:
        lot.LotStatus = "LOTOUT"
        lot.EndTime = now
    elif rp.NextNo == 99999:
        lot.Seq += 1
        lot.RoutingNo = 99999
        lot.LotStatus = "완료"
        lot.EndTime = now
    else:
        lot.Seq += 1
        lot.RoutingNo = rp.NextNo
        lot.LotStatus = "진행"

    db.commit()
    return {"ok": True, "message": f"LOT {lot.Lot} 공정실적이 처리되었습니다."}


def stop_lot(db: Session, payload: LotStopRequest) -> dict:
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.LotStop_Stop :Lot, :Seq, :Alarm, :StopReason, :EventUser",
            payload.model_dump(),
        )
        return {"ok": True, "message": f"LOT {payload.Lot}가 중지되었습니다."}

    lot = db.query(Lot).filter(Lot.Lot == payload.Lot).first()
    if not lot or lot.LotStatus not in ("생성", "진행"):
        raise HTTPException(status_code=400, detail="중지할 수 없는 LOT 상태입니다.")
    now = datetime.now()
    db.add(LotStop(
        Lot=lot.Lot,
        Seq=payload.Seq,
        Alarm=payload.Alarm,
        Status="중지",
        StopTime=now,
        StopReason=payload.StopReason,
        StopWorker=payload.EventUser,
        LotStatus=lot.LotStatus,
        ReleaseTime=datetime(1900, 1, 1),
        ReleaseReason="",
        ReleaseWorker="",
        EventTime=now,
        EventUser=payload.EventUser,
    ))
    lot.LotStatus = "중지"
    lot.EventTime = now
    lot.EventUser = payload.EventUser
    db.commit()
    return {"ok": True, "message": f"LOT {lot.Lot}가 중지되었습니다."}


def release_lot(db: Session, payload: LotReleaseRequest) -> dict:
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.LotStop_Release :StopID, :ReleaseReason, :EventUser",
            payload.model_dump(),
        )
        return {"ok": True, "message": "LOT 중지가 해제되었습니다."}

    stop = db.query(LotStop).filter(LotStop.StopID == payload.StopID, LotStop.Status == "중지").first()
    if not stop:
        raise HTTPException(status_code=404, detail="중지 중인 LOT 이력이 없습니다.")
    now = datetime.now()
    stop.Status = "해제"
    stop.ReleaseTime = now
    stop.ReleaseReason = payload.ReleaseReason
    stop.ReleaseWorker = payload.EventUser
    stop.EventTime = now
    stop.EventUser = payload.EventUser

    lot = db.query(Lot).filter(Lot.Lot == stop.Lot).first()
    if lot:
        lot.LotStatus = stop.LotStatus
        lot.EventTime = now
        lot.EventUser = payload.EventUser
    db.commit()
    return {"ok": True, "message": "LOT 중지가 해제되었습니다."}


def save_spec_results(db: Session, payload: SpecResultSaveRequest) -> dict:
    spec_info = ";".join(f"{s.Spec},{s.Result},{s.Judgment}" for s in payload.Specs)
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.SpecResult_Save :Lot, :Seq, :SpecInfo, :EventUser",
            {
                "Lot": payload.Lot,
                "Seq": payload.Seq,
                "SpecInfo": spec_info,
                "EventUser": payload.EventUser,
            },
        )
        return {"ok": True, "message": "검사 실적이 저장되었습니다."}

    now = datetime.now()
    for s in payload.Specs:
        row = (
            db.query(SpecResult)
            .filter(SpecResult.Lot == payload.Lot, SpecResult.Seq == payload.Seq, SpecResult.Spec == s.Spec)
            .first()
        )
        if row:
            row.Result = s.Result
            row.Judgment = s.Judgment
            row.EventTime = now
            row.EventUser = payload.EventUser
        else:
            db.add(SpecResult(
                Lot=payload.Lot,
                Seq=payload.Seq,
                Spec=s.Spec,
                Result=s.Result,
                Judgment=s.Judgment,
                EventTime=now,
                EventUser=payload.EventUser,
            ))
    db.commit()
    return {"ok": True, "message": "검사 실적이 저장되었습니다."}


def stop_machine(db: Session, payload: MachineStopRequest) -> dict:
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.MachineStop_Stop :Machine, :StopCode, :StopReason, :EventUser",
            payload.model_dump(),
        )
        return {"ok": True, "message": f"설비 {payload.Machine}가 중지되었습니다."}

    machine = db.query(Machine).filter(Machine.Machine == payload.Machine).first()
    if not machine:
        raise HTTPException(status_code=404, detail="설비를 찾을 수 없습니다.")
    if machine.Status == "STOP":
        raise HTTPException(status_code=400, detail="이미 중지된 설비입니다.")
    now = datetime.now()
    stop = MachineStop(
        Machine=machine.Machine,
        StopCode=payload.StopCode,
        Status="STOP",
        StopTime=now,
        StopReason=payload.StopReason,
        StopWorker=payload.EventUser,
        PrevStatus=machine.Status,
        ReleaseTime=datetime(1900, 1, 1),
        ReleaseReason="",
        ReleaseWorker="",
        EventTime=now,
        EventUser=payload.EventUser,
    )
    db.add(stop)
    db.flush()
    machine.Status = "STOP"
    machine.StopID = stop.StopID
    machine.EventTime = now
    machine.EventUser = payload.EventUser
    db.commit()
    return {"ok": True, "message": f"설비 {machine.Machine}가 중지되었습니다."}


def release_machine(db: Session, payload: MachineReleaseRequest) -> dict:
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.MachineStop_Release :StopID, :ReleaseReason, :EventUser",
            payload.model_dump(),
        )
        return {"ok": True, "message": "설비 중지가 해제되었습니다."}

    stop = db.query(MachineStop).filter(MachineStop.StopID == payload.StopID, MachineStop.Status == "STOP").first()
    if not stop:
        raise HTTPException(status_code=404, detail="중지 중인 설비 이력이 없습니다.")
    now = datetime.now()
    stop.Status = "RELEASE"
    stop.ReleaseTime = now
    stop.ReleaseReason = payload.ReleaseReason
    stop.ReleaseWorker = payload.EventUser
    stop.EventTime = now
    stop.EventUser = payload.EventUser

    machine = db.query(Machine).filter(Machine.Machine == stop.Machine).first()
    if machine:
        machine.Status = stop.PrevStatus
        machine.StopID = 0
        machine.EventTime = now
        machine.EventUser = payload.EventUser
    db.commit()
    return {"ok": True, "message": "설비 중지가 해제되었습니다."}


def get_machine_stops(
    db: Session,
    start_date: date | None = None,
    end_date: date | None = None,
    factory: int | None = None,
    line: int | None = None,
    process: int | None = None,
    machine: str | None = None,
) -> dict:
    """설비 중지 이력 조회.

    기간과 겹치는 중지를 모두 포함하므로, 기간 전에 시작해 아직 해제되지 않은 중지도 조회된다.
    중지시간은 기간으로 자르지 않은 전체 시간이며, 미해제 건은 현재시간까지로 계산한다.
    """
    if start_date and end_date and start_date > end_date:
        raise HTTPException(status_code=400, detail="시작일이 종료일보다 클 수 없습니다.")

    now = current_time(db)

    q = (
        db.query(MachineStop, Machine, Factory.Name, Line.Name, Process.Name)
        .outerjoin(Machine, Machine.Machine == MachineStop.Machine)
        .outerjoin(Factory, Factory.Factory == Machine.Factory)
        .outerjoin(Line, Line.Line == Machine.Line)
        .outerjoin(Process, Process.Process == Machine.Process)
    )
    if start_date:
        q = q.filter(or_(
            MachineStop.Status == "STOP",
            MachineStop.ReleaseTime >= datetime.combine(start_date, datetime.min.time()),
        ))
    if end_date:
        q = q.filter(MachineStop.StopTime < datetime.combine(end_date + timedelta(days=1), datetime.min.time()))
    if factory is not None:
        q = q.filter(Machine.Factory == factory)
    if line is not None:
        q = q.filter(Machine.Line == line)
    if process is not None:
        q = q.filter(Machine.Process == process)
    if machine:
        q = q.filter(MachineStop.Machine == machine)

    items = []
    for stop, mc, factory_name, line_name, process_name in q.order_by(
        MachineStop.StopTime.desc(), MachineStop.StopID.desc()
    ).all():
        ongoing = stop.Status == "STOP"
        stop_seconds = max(int(((now if ongoing else stop.ReleaseTime) - stop.StopTime).total_seconds()), 0)
        items.append({
            "StopID": stop.StopID,
            "Machine": stop.Machine,
            "MachineName": mc.Name if mc else stop.Machine,
            "FactoryName": factory_name or "-",
            "LineName": line_name or "-",
            "ProcessName": process_name or "-",
            "StopCode": stop.StopCode,
            "Ongoing": ongoing,
            "StopReason": stop.StopReason,
            "StopWorker": stop.StopWorker,
            "StopTime": stop.StopTime.isoformat(),
            "ReleaseTime": None if ongoing else stop.ReleaseTime.isoformat(),
            "ReleaseReason": stop.ReleaseReason,
            "ReleaseWorker": stop.ReleaseWorker,
            "StopSeconds": stop_seconds,
        })

    total_seconds = sum(item["StopSeconds"] for item in items)
    return {
        "now": now.isoformat(),
        "summary": {
            "count": len(items),
            "ongoing_count": sum(item["Ongoing"] for item in items),
            "machine_count": len({item["Machine"] for item in items}),
            "total_seconds": total_seconds,
            "avg_seconds": total_seconds // len(items) if items else 0,
        },
        "items": items,
    }


# ---------- 코드 조회 & 공정(dbo.Process) 관리 ----------
def list_codes(db: Session, key_id: str, include_all: bool = False) -> list[dict]:
    rows = (
        db.query(Code)
        .filter(Code.KeyID == key_id)
        .order_by(Code.Code.asc())
        .all()
    )
    items = [{"Code": r.Code, "Name": r.Name, "KeyID": r.KeyID} for r in rows]
    if include_all:
        items.insert(0, {"Code": 0, "Name": "전체", "KeyID": key_id})
    return items


def select_processes(db: Session, gubun: str = "전체") -> list[dict]:
    gubun_val = (gubun or "전체").strip() or "전체"
    if _is_mssql():
        rows = db.execute(
            text("EXEC dbo.Process_Select :Gubun"),
            {"Gubun": gubun_val},
        ).mappings().all()
        return [
            {
                "Process": r["Process"],
                "Name": r["Name"],
                "Work": r["Work"],
                "Type": r["Type"],
                "MachineFlag": str(r["MachineFlag"]).strip(),
                "EventTime": r["EventTime"].isoformat() if r.get("EventTime") else None,
                "EventUser": r.get("EventUser", ""),
            }
            for r in rows
        ]

    q = db.query(Process)
    if gubun_val != "전체":
        q = q.filter(Process.Type == gubun_val)
    rows = q.order_by(Process.Process.asc()).all()
    return [
        {
            "Process": p.Process,
            "Name": p.Name,
            "Work": p.Work,
            "Type": p.Type,
            "MachineFlag": str(p.MachineFlag).strip(),
            "EventTime": p.EventTime.isoformat() if p.EventTime else None,
            "EventUser": p.EventUser,
        }
        for p in rows
    ]


def save_process(db: Session, payload: ProcessSaveRequest) -> dict:
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.Process_Save :Process, :Name, :Work, :Type, :MachineFlag, :EventTime, :EventUser",
            {
                "Process": payload.Process,
                "Name": payload.Name.strip(),
                "Work": payload.Work.strip(),
                "Type": payload.Type.strip(),
                "MachineFlag": payload.MachineFlag.strip(),
                "EventTime": datetime.now(),
                "EventUser": payload.EventUser.strip() or "SYSTEM",
            },
        )
        return {"ok": True, "Process": payload.Process, "message": f"공정 {payload.Process} 저장 완료"}

    # SQLite 데모 모드에서도 Process_Save 검증 로직을 동일하게 수행
    valid_work = db.query(Code).filter(Code.KeyID == "Process.Work", Code.Name == payload.Work.strip()).first()
    if not valid_work:
        raise HTTPException(status_code=400, detail=f"Process_Save : Work 지정 오류[Work = {payload.Work}]")

    valid_type = db.query(Code).filter(Code.KeyID == "Process.Type", Code.Name == payload.Type.strip()).first()
    if not valid_type:
        raise HTTPException(status_code=400, detail=f"Process_Save : Type 지정 오류[Type = {payload.Type}]")

    now = datetime.now()
    existing = db.query(Process).filter(Process.Process == payload.Process).first()
    if existing:
        existing.Name = payload.Name.strip()
        existing.Work = payload.Work.strip()
        existing.Type = payload.Type.strip()
        existing.MachineFlag = payload.MachineFlag.strip()
        existing.EventTime = now
        existing.EventUser = payload.EventUser.strip() or "SYSTEM"
    else:
        db.add(Process(
            Process=payload.Process,
            Name=payload.Name.strip(),
            Work=payload.Work.strip(),
            Type=payload.Type.strip(),
            MachineFlag=payload.MachineFlag.strip(),
            EventTime=now,
            EventUser=payload.EventUser.strip() or "SYSTEM",
        ))
    db.commit()
    return {"ok": True, "Process": payload.Process, "message": f"공정 {payload.Process} 저장 완료"}


def delete_process(db: Session, process_code: int) -> dict:
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.Process_Delete :Process",
            {"Process": process_code},
        )
        return {"ok": True, "Process": process_code, "message": f"공정 {process_code} 삭제 완료"}

    existing = db.query(Process).filter(Process.Process == process_code).first()
    if not existing:
        raise HTTPException(status_code=404, detail=f"Process_Delete : 삭제 에러 발생[Process = {process_code}]")
    db.delete(existing)
    db.commit()
    return {"ok": True, "Process": process_code, "message": f"공정 {process_code} 삭제 완료"}


# ---------- 공장(dbo.Factory) 관리 ----------
def list_factories(db: Session) -> list[dict]:
    rows = db.query(Factory).order_by(Factory.Factory.asc()).all()
    return [
        {
            "Factory": f.Factory,
            "Name": f.Name,
            "EventTime": f.EventTime.isoformat() if f.EventTime else None,
            "EventUser": f.EventUser,
        }
        for f in rows
    ]


def save_factory(db: Session, payload: FactorySaveRequest) -> dict:
    now = datetime.now()
    name = payload.Name.strip()
    user = payload.EventUser.strip() or "SYSTEM"
    if not name:
        raise HTTPException(status_code=400, detail="공장명(Name)을 입력하세요.")

    existing = db.query(Factory).filter(Factory.Factory == payload.Factory).first()
    if existing:
        existing.Name = name
        existing.EventTime = now
        existing.EventUser = user
    else:
        db.add(Factory(
            Factory=payload.Factory,
            Name=name,
            EventTime=now,
            EventUser=user,
        ))
    db.commit()
    return {"ok": True, "Factory": payload.Factory, "message": f"공장 {payload.Factory} 저장 완료"}


def delete_factory(db: Session, factory_code: int) -> dict:
    existing = db.query(Factory).filter(Factory.Factory == factory_code).first()
    if not existing:
        raise HTTPException(status_code=404, detail=f"삭제할 공장코드가 없습니다. [Factory = {factory_code}]")
    if db.query(Line).filter(Line.Factory == factory_code).first():
        raise HTTPException(status_code=400, detail=f"공장 {factory_code}에 소속된 라인이 있어 삭제할 수 없습니다.")
    db.delete(existing)
    db.commit()
    return {"ok": True, "Factory": factory_code, "message": f"공장 {factory_code} 삭제 완료"}


# ---------- 라인(dbo.Line) 관리 ----------
def save_line(db: Session, payload: LineSaveRequest) -> dict:
    now = datetime.now()
    name = payload.Name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="라인명(Name)을 입력하세요.")
    if not db.query(Factory).filter(Factory.Factory == payload.Factory).first():
        raise HTTPException(status_code=400, detail=f"공장코드 지정 오류[Factory = {payload.Factory}]")
    line = db.query(Line).filter(Line.Line == payload.Line).first()
    if line is None:
        line = Line(Line=payload.Line, Factory=payload.Factory)
        db.add(line)
    line.Factory = payload.Factory
    line.Name = name
    line.EventTime = now
    line.EventUser = payload.EventUser.strip() or "SYSTEM"
    db.commit()
    return {"ok": True, "Line": payload.Line, "message": f"라인 {payload.Line} 저장 완료"}


def delete_line(db: Session, line_code: int) -> dict:
    line = db.query(Line).filter(Line.Line == line_code).first()
    if line is None:
        raise HTTPException(status_code=404, detail=f"삭제할 라인코드가 없습니다. [Line = {line_code}]")
    db.delete(line)
    db.commit()
    return {"ok": True, "Line": line_code, "message": f"라인 {line_code} 삭제 완료"}


# ---------- 관리번호(dbo.Management) 관리 ----------
def select_managements(db: Session, management: str = "전체") -> list[dict]:
    mgmt_val = (management or "전체").strip() or "전체"
    routings = {r.Routing: r.Name for r in db.query(Routing).all()}

    if _is_mssql():
        rows = db.execute(
            text("EXEC dbo.Management_Select :Management"),
            {"Management": mgmt_val},
        ).mappings().all()
        return [
            {
                "Management": r["Management"],
                "Name": r["Name"],
                "Routing": r["Routing"],
                "RoutingName": routings.get(r["Routing"], str(r["Routing"])),
                "Customer": r["Customer"],
                "Memory": r["Memory"],
                "PCB": r["PCB"],
                "Lens": r["Lens"],
                "Battery": r["Battery"],
                "CPU": r["CPU"],
                "Screen": r["Screen"],
                "LotSize": r["LotSize"],
                "EventTime": r["EventTime"].isoformat() if r.get("EventTime") else None,
                "EventUser": r.get("EventUser", ""),
            }
            for r in rows
        ]

    q = db.query(Management)
    if mgmt_val != "전체":
        q = q.filter(Management.Management == mgmt_val)
    rows = q.order_by(Management.Management.asc()).all()
    return [
        {
            "Management": m.Management,
            "Name": m.Name,
            "Routing": m.Routing,
            "RoutingName": routings.get(m.Routing, str(m.Routing)),
            "Customer": m.Customer,
            "Memory": m.Memory,
            "PCB": m.PCB,
            "Lens": m.Lens,
            "Battery": m.Battery,
            "CPU": m.CPU,
            "Screen": m.Screen,
            "LotSize": m.LotSize,
            "EventTime": m.EventTime.isoformat() if m.EventTime else None,
            "EventUser": m.EventUser,
        }
        for m in rows
    ]


def save_management(db: Session, payload: ManagementSaveRequest) -> dict:
    mgmt_code = (payload.Management or "").strip()
    name = payload.Name.strip()
    customer = payload.Customer.strip()
    user = payload.EventUser.strip() or "SYSTEM"

    if _is_mssql():
        _exec_sp(
            db,
            """EXEC dbo.Management_Save
                :Management, :Name, :Routing, :Customer,
                :Memory, :PCB, :Lens, :Battery, :CPU, :Screen,
                :LotSize, :EventTime, :EventUser""",
            {
                "Management": mgmt_code,
                "Name": name,
                "Routing": payload.Routing,
                "Customer": customer,
                "Memory": payload.Memory.strip(),
                "PCB": payload.PCB.strip(),
                "Lens": payload.Lens.strip(),
                "Battery": payload.Battery.strip(),
                "CPU": payload.CPU.strip(),
                "Screen": payload.Screen.strip(),
                "LotSize": payload.LotSize,
                "EventTime": datetime.now(),
                "EventUser": user,
            },
        )
        return {"ok": True, "Management": mgmt_code or "(자동채번)", "message": f"관리번호 저장 완료 ({mgmt_code or '신규 자동채번'})"}

    # SQLite 데모 호환 검증 (Management_Save / Management_Create 규칙 동일 적용)
    if not name:
        raise HTTPException(status_code=400, detail="Management_Save : 제품명이 지정되지 않았습니다.")
    if not db.query(Routing).filter(Routing.Routing == payload.Routing).first():
        raise HTTPException(status_code=400, detail=f"Management_Save : ROUTING번호 없음[Routing = {payload.Routing}]")
    if not customer:
        raise HTTPException(status_code=400, detail="Management_Save : 고객명을 공백으로 지정할 수 없습니다.")
    if payload.LotSize > 1000:
        raise HTTPException(status_code=400, detail=f"Management_Save : Lot Size는 1000 이하로 지정해야 합니다.[LotSize = {payload.LotSize}]")

    now = datetime.now()
    existing = db.query(Management).filter(Management.Management == mgmt_code).first() if mgmt_code else None
    if existing:
        existing.Name = name
        existing.Routing = payload.Routing
        existing.Customer = customer
        existing.Memory = payload.Memory.strip()
        existing.PCB = payload.PCB.strip()
        existing.Lens = payload.Lens.strip()
        existing.Battery = payload.Battery.strip()
        existing.CPU = payload.CPU.strip()
        existing.Screen = payload.Screen.strip()
        existing.LotSize = payload.LotSize
        existing.EventTime = now
        existing.EventUser = user
    else:
        if not mgmt_code:
            ym = now.strftime("%Y%m")
            serial_row = (
                db.query(LastSerial)
                .filter(LastSerial.YearMonth == ym, LastSerial.SerialType == "MANAGEMENTID")
                .first()
            )
            seq_no = (serial_row.MaxSerial if serial_row else 0) + 1
            if serial_row:
                serial_row.MaxSerial = seq_no
                serial_row.EventTime = now
                serial_row.EventUser = user
            else:
                db.add(LastSerial(YearMonth=ym, SerialType="MANAGEMENTID", MaxSerial=seq_no, EventTime=now, EventUser=user))
            mgmt_code = f"HP{ym[2:]}{seq_no:04d}"

        db.add(Management(
            Management=mgmt_code,
            Name=name,
            Routing=payload.Routing,
            Customer=customer,
            Memory=payload.Memory.strip(),
            PCB=payload.PCB.strip(),
            Lens=payload.Lens.strip(),
            Battery=payload.Battery.strip(),
            CPU=payload.CPU.strip(),
            Screen=payload.Screen.strip(),
            LotSize=payload.LotSize,
            EventTime=now,
            EventUser=user,
        ))
        if not db.query(Material).filter(Material.Material == mgmt_code).first():
            db.add(Material(Material=mgmt_code, Name=name, Type="FERT", EventTime=now, EventUser=user))

    db.commit()
    return {"ok": True, "Management": mgmt_code, "message": f"관리번호 {mgmt_code} 저장 완료"}


def delete_management(db: Session, management_code: str) -> dict:
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.Management_Delete :Management",
            {"Management": management_code},
        )
        return {"ok": True, "Management": management_code, "message": f"관리번호 {management_code} 삭제 완료"}

    if db.query(ManagementSpec).filter(ManagementSpec.Management == management_code).first():
        raise HTTPException(
            status_code=400,
            detail=f"Management_Delete : ManagementSpec에 사양정보가 존재하여 삭제 불가[Management = {management_code}]",
        )
    if db.query(BillOfMaterial).filter(BillOfMaterial.Management == management_code).first():
        raise HTTPException(
            status_code=400,
            detail=f"Management_Delete : BillOfMaterial에 BOM정보가 존재하여 삭제 불가[Management = {management_code}]",
        )
    existing = db.query(Management).filter(Management.Management == management_code).first()
    if not existing:
        raise HTTPException(status_code=404, detail=f"Management_Delete : 삭제 에러 발생[Management = {management_code}]")
    db.delete(existing)
    db.commit()
    return {"ok": True, "Management": management_code, "message": f"관리번호 {management_code} 삭제 완료"}


# ---------- 불량코드(dbo.Defect) 관리 ----------
def list_defects(db: Session, process: int | None = None) -> list[dict]:
    procs = {p.Process: p.Name for p in db.query(Process).all()}
    q = db.query(Defect)
    if process is not None:
        q = q.filter((Defect.Process == process) | (Defect.Process.is_(None)))
    rows = q.order_by(Defect.SortSeq.asc(), Defect.Defect.asc()).all()
    return [
        {
            "Defect": d.Defect,
            "Name": d.Name,
            "Process": d.Process,
            "ProcessName": procs.get(d.Process, "-" if d.Process is None else str(d.Process)),
            "SortSeq": d.SortSeq,
            "EventTime": d.EventTime.isoformat() if d.EventTime else None,
            "EventUser": d.EventUser,
        }
        for d in rows
    ]


def save_defect(db: Session, payload: DefectSaveRequest) -> dict:
    code = payload.Defect.strip()
    name = payload.Name.strip()
    user = payload.EventUser.strip() or "SYSTEM"
    if not code or not name:
        raise HTTPException(status_code=400, detail="불량코드(Defect)와 불량명(Name)을 입력하세요.")

    now = datetime.now()
    existing = db.query(Defect).filter(Defect.Defect == code).first()
    if existing:
        existing.Name = name
        existing.Process = payload.Process
        existing.SortSeq = payload.SortSeq
        existing.EventTime = now
        existing.EventUser = user
    else:
        db.add(Defect(
            Defect=code,
            Name=name,
            Process=payload.Process,
            SortSeq=payload.SortSeq,
            EventTime=now,
            EventUser=user,
        ))
    db.commit()
    return {"ok": True, "Defect": code, "message": f"불량코드 {code} 저장 완료"}


def delete_defect(db: Session, defect_code: str) -> dict:
    existing = db.query(Defect).filter(Defect.Defect == defect_code).first()
    if not existing:
        raise HTTPException(status_code=404, detail=f"삭제할 불량코드가 없습니다. [Defect = {defect_code}]")
    db.delete(existing)
    db.commit()
    return {"ok": True, "Defect": defect_code, "message": f"불량코드 {defect_code} 삭제 완료"}


# ---------- 알람코드(dbo.Alarm) 관리 ----------
def list_alarms(db: Session) -> list[dict]:
    rows = db.query(Alarm).order_by(Alarm.Alarm.asc()).all()
    return [
        {
            "Alarm": a.Alarm,
            "Name": a.Name,
            "EventTime": a.EventTime.isoformat() if a.EventTime else None,
            "EventUser": a.EventUser,
        }
        for a in rows
    ]


def save_alarm(db: Session, payload: AlarmSaveRequest) -> dict:
    code = payload.Alarm.strip()
    name = payload.Name.strip()
    user = payload.EventUser.strip() or "SYSTEM"
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.Alarm_Save :Alarm, :Name, :EventTime, :EventUser",
            {
                "Alarm": code,
                "Name": name,
                "EventTime": datetime.now(),
                "EventUser": user,
            },
        )
        return {"ok": True, "Alarm": code, "message": f"알람코드 {code} 저장 완료"}

    if not code or not name:
        raise HTTPException(status_code=400, detail="알람코드(Alarm)와 알람명(Name)을 입력하세요.")
    now = datetime.now()
    existing = db.query(Alarm).filter(Alarm.Alarm == code).first()
    if existing:
        existing.Name = name
        existing.EventTime = now
        existing.EventUser = user
    else:
        db.add(Alarm(Alarm=code, Name=name, EventTime=now, EventUser=user))
    db.commit()
    return {"ok": True, "Alarm": code, "message": f"알람코드 {code} 저장 완료"}


def delete_alarm(db: Session, alarm_code: str) -> dict:
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.Alarm_Delete :Alarm",
            {"Alarm": alarm_code},
        )
        return {"ok": True, "Alarm": alarm_code, "message": f"알람코드 {alarm_code} 삭제 완료"}

    existing = db.query(Alarm).filter(Alarm.Alarm == alarm_code).first()
    if not existing:
        raise HTTPException(status_code=404, detail=f"Alarm_Delete : 삭제 에러 발생[Alarm = {alarm_code}]")
    db.delete(existing)
    db.commit()
    return {"ok": True, "Alarm": alarm_code, "message": f"알람코드 {alarm_code} 삭제 완료"}


# ---------- 자재 기준정보(dbo.Material) 관리 ----------
def list_materials(db: Session) -> list[dict]:
    rows = db.query(Material).order_by(Material.Material.asc()).all()
    return [
        {
            "Material": row.Material,
            "Name": row.Name,
            "Type": row.Type,
            "EventTime": row.EventTime.isoformat() if row.EventTime else None,
            "EventUser": row.EventUser,
        }
        for row in rows
    ]


def save_material(db: Session, payload: MaterialSaveRequest) -> dict:
    code = payload.Material.strip()
    name = payload.Name.strip()
    material_type = payload.Type.strip()
    user = payload.EventUser.strip() or "SYSTEM"
    if not code or not name or not material_type:
        raise HTTPException(status_code=400, detail="자재코드(Material), 자재명(Name), 자재유형(Type)을 입력하세요.")

    now = datetime.now()
    existing = db.query(Material).filter(Material.Material == code).first()
    if existing:
        existing.Name = name
        existing.Type = material_type
        existing.EventTime = now
        existing.EventUser = user
    else:
        db.add(Material(Material=code, Name=name, Type=material_type, EventTime=now, EventUser=user))
    db.commit()
    return {"ok": True, "Material": code, "message": f"자재 {code} 저장 완료"}


def delete_material(db: Session, material_code: str) -> dict:
    existing = db.query(Material).filter(Material.Material == material_code).first()
    if not existing:
        raise HTTPException(status_code=404, detail=f"삭제할 자재가 없습니다. [Material = {material_code}]")
    try:
        db.delete(existing)
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"자재 {material_code} 삭제 실패: 재고 또는 BOM에서 사용 중인지 확인하세요.") from exc
    return {"ok": True, "Material": material_code, "message": f"자재 {material_code} 삭제 완료"}


# ---------- 라우팅 기준정보(dbo.Routing) 관리 ----------
def list_routings(db: Session) -> list[dict]:
    rows = db.query(Routing).order_by(Routing.Routing.asc()).all()
    return [
        {
            "Routing": row.Routing,
            "Name": row.Name,
            "EventTime": row.EventTime.isoformat() if row.EventTime else None,
            "EventUser": row.EventUser,
        }
        for row in rows
    ]


def save_routing(db: Session, payload: RoutingSaveRequest) -> dict:
    code = payload.Routing
    name = payload.Name.strip()
    user = payload.EventUser.strip() or "SYSTEM"
    if not name:
        raise HTTPException(status_code=400, detail="라우팅명(Name)을 입력하세요.")

    now = datetime.now()
    existing = db.query(Routing).filter(Routing.Routing == code).first()
    if existing:
        existing.Name = name
        existing.EventTime = now
        existing.EventUser = user
    else:
        db.add(Routing(Routing=code, Name=name, EventTime=now, EventUser=user))
    db.commit()
    return {"ok": True, "Routing": code, "message": f"라우팅 {code} 저장 완료"}


def delete_routing(db: Session, routing_code: int) -> dict:
    existing = db.query(Routing).filter(Routing.Routing == routing_code).first()
    if not existing:
        raise HTTPException(status_code=404, detail=f"삭제할 라우팅이 없습니다. [Routing = {routing_code}]")
    used_by_management = db.query(Management).filter(Management.Routing == routing_code).first()
    used_by_process = db.query(RoutingProcess).filter(RoutingProcess.Routing == routing_code).first()
    if used_by_management or used_by_process:
        raise HTTPException(status_code=400, detail=f"라우팅 {routing_code}은 관리번호 또는 라우팅 공정에서 사용 중이라 삭제할 수 없습니다.")
    db.delete(existing)
    db.commit()
    return {"ok": True, "Routing": routing_code, "message": f"라우팅 {routing_code} 삭제 완료"}


def list_routing_processes(db: Session, routing_code: int) -> list[dict]:
    routing_names = {row.Routing: row.Name for row in db.query(Routing).all()}
    process_names = {row.Process: row.Name for row in db.query(Process).all()}
    rows = (
        db.query(RoutingProcess)
        .filter(RoutingProcess.Routing == routing_code)
        .order_by(RoutingProcess.RoutingNo.asc())
        .all()
    )
    return [
        {
            "RoutingNo": row.RoutingNo,
            "Routing": row.Routing,
            "RoutingName": routing_names.get(row.Routing, str(row.Routing)),
            "Process": row.Process,
            "ProcessName": process_names.get(row.Process, str(row.Process)),
            "Work": row.Work,
            "PrevNo": row.PrevNo,
            "NextNo": row.NextNo,
            "ReworkNo": row.ReworkNo,
            "PlanLeadTime": row.PlanLeadTime,
            "EventTime": row.EventTime.isoformat() if row.EventTime else None,
            "EventUser": row.EventUser,
        }
        for row in rows
    ]


def save_routing_process(db: Session, payload: RoutingProcessSaveRequest) -> dict:
    if not db.query(Routing).filter(Routing.Routing == payload.Routing).first():
        raise HTTPException(status_code=400, detail=f"라우팅이 없습니다. [Routing = {payload.Routing}]")
    if not db.query(Process).filter(Process.Process == payload.Process).first():
        raise HTTPException(status_code=400, detail=f"공정이 없습니다. [Process = {payload.Process}]")

    routing_no = payload.RoutingNo
    if routing_no == 0:
        routing_no = (db.query(func.max(RoutingProcess.RoutingNo)).scalar() or 0) + 1
    existing = db.query(RoutingProcess).filter(RoutingProcess.RoutingNo == routing_no).first()
    if existing and existing.Routing != payload.Routing:
        raise HTTPException(status_code=400, detail=f"RoutingNo {routing_no}은 다른 라우팅에서 사용 중입니다.")

    now = datetime.now()
    values = {
        "Routing": payload.Routing,
        "Process": payload.Process,
        "Work": payload.Work.strip(),
        "PrevNo": payload.PrevNo,
        "NextNo": payload.NextNo,
        "ReworkNo": payload.ReworkNo,
        "PlanLeadTime": payload.PlanLeadTime,
        "EventTime": now,
        "EventUser": payload.EventUser.strip() or "SYSTEM",
    }
    if existing:
        for key, value in values.items():
            setattr(existing, key, value)
    else:
        db.add(RoutingProcess(RoutingNo=routing_no, **values))
    db.commit()
    return {"ok": True, "RoutingNo": routing_no, "message": f"라우팅 공정 {routing_no} 저장 완료"}


def delete_routing_process(db: Session, routing_no: int, routing_code: int) -> dict:
    existing = (
        db.query(RoutingProcess)
        .filter(RoutingProcess.RoutingNo == routing_no, RoutingProcess.Routing == routing_code)
        .first()
    )
    if not existing:
        raise HTTPException(status_code=404, detail=f"삭제할 라우팅 공정이 없습니다. [RoutingNo = {routing_no}]")
    if db.query(Lot).filter(Lot.RoutingNo == routing_no).first():
        raise HTTPException(status_code=400, detail=f"라우팅 공정 {routing_no}은 LOT 이력에서 사용 중이라 삭제할 수 없습니다.")
    db.delete(existing)
    db.commit()
    return {"ok": True, "RoutingNo": routing_no, "message": f"라우팅 공정 {routing_no} 삭제 완료"}


# ---------- 사양 기준정보(dbo.Spec) 관리 ----------
def list_specs(db: Session) -> list[dict]:
    rows = db.query(Spec).order_by(Spec.Spec.asc()).all()
    return [
        {
            "Spec": row.Spec,
            "Name": row.Name,
            "Type": row.Type,
            "COMBO": row.COMBO,
            "EventTime": row.EventTime.isoformat() if row.EventTime else None,
            "EventUser": row.EventUser,
        }
        for row in rows
    ]


def save_spec(db: Session, payload: SpecSaveRequest) -> dict:
    name = payload.Name.strip()
    spec_type = payload.Type.strip()
    combo = payload.COMBO.strip() or "없음"
    user = payload.EventUser.strip() or "SYSTEM"
    if not name or not spec_type:
        raise HTTPException(status_code=400, detail="사양명(Name)과 형식(Type)을 입력하세요.")
    now = datetime.now()
    existing = db.query(Spec).filter(Spec.Spec == payload.Spec).first()
    if existing:
        existing.Name = name
        existing.Type = spec_type
        existing.COMBO = combo
        existing.EventTime = now
        existing.EventUser = user
    else:
        db.add(Spec(
            Spec=payload.Spec,
            Name=name,
            Type=spec_type,
            COMBO=combo,
            EventTime=now,
            EventUser=user,
        ))
    db.commit()
    return {"ok": True, "Spec": payload.Spec, "message": f"사양 {payload.Spec} 저장 완료"}


def delete_spec(db: Session, spec_code: int) -> dict:
    existing = db.query(Spec).filter(Spec.Spec == spec_code).first()
    if not existing:
        raise HTTPException(status_code=404, detail=f"삭제할 사양이 없습니다. [Spec = {spec_code}]")
    used_in_management = db.query(ManagementSpec).filter(ManagementSpec.Spec == spec_code).first()
    used_in_results = db.query(SpecResult).filter(SpecResult.Spec == spec_code).first()
    if used_in_management or used_in_results:
        raise HTTPException(status_code=400, detail=f"사양 {spec_code}은 기종별 사양 또는 검사실적에서 사용 중이라 삭제할 수 없습니다.")
    db.delete(existing)
    db.commit()
    return {"ok": True, "Spec": spec_code, "message": f"사양 {spec_code} 삭제 완료"}


# ---------- 창고 기준정보(dbo.WhereHouse) 관리 ----------
def list_warehouses(db: Session) -> list[dict]:
    rows = db.query(WhereHouse).order_by(WhereHouse.WhereHouse.asc()).all()
    return [
        {
            "WhereHouse": row.WhereHouse,
            "Name": row.Name,
            "Type": row.Type,
            "Factory": row.Factory,
            "Line": row.Line,
            "EventTime": row.EventTime.isoformat() if row.EventTime else None,
            "EventUser": row.EventUser,
        }
        for row in rows
    ]


def save_warehouse(db: Session, payload: WhereHouseSaveRequest) -> dict:
    code = payload.WhereHouse.strip()
    name = payload.Name.strip()
    warehouse_type = payload.Type.strip()
    user = payload.EventUser.strip() or "SYSTEM"
    if not code or not name or not warehouse_type:
        raise HTTPException(status_code=400, detail="창고코드, 창고명, 창고유형을 모두 입력하세요.")
    if payload.Factory != 0 and not db.query(Factory).filter(Factory.Factory == payload.Factory).first():
        raise HTTPException(status_code=400, detail=f"공장코드가 없습니다. [Factory = {payload.Factory}]")
    if payload.Line != 0:
        line = db.query(Line).filter(Line.Line == payload.Line).first()
        if not line:
            raise HTTPException(status_code=400, detail=f"라인코드가 없습니다. [Line = {payload.Line}]")
        if line.Factory != payload.Factory:
            raise HTTPException(status_code=400, detail=f"선택한 라인은 공장 {line.Factory} 소속입니다. [Line = {payload.Line}]")

    now = datetime.now()
    existing = db.query(WhereHouse).filter(WhereHouse.WhereHouse == code).first()
    if existing:
        existing.Name = name
        existing.Type = warehouse_type
        existing.Factory = payload.Factory
        existing.Line = payload.Line
        existing.EventTime = now
        existing.EventUser = user
    else:
        db.add(WhereHouse(
            WhereHouse=code,
            Name=name,
            Type=warehouse_type,
            Factory=payload.Factory,
            Line=payload.Line,
            EventTime=now,
            EventUser=user,
        ))
    db.commit()
    return {"ok": True, "WhereHouse": code, "message": f"창고 {code} 저장 완료"}


def delete_warehouse(db: Session, warehouse_code: str) -> dict:
    existing = db.query(WhereHouse).filter(WhereHouse.WhereHouse == warehouse_code).first()
    if not existing:
        raise HTTPException(status_code=404, detail=f"삭제할 창고가 없습니다. [WhereHouse = {warehouse_code}]")
    used_in_inventory = db.query(MaterialInventory).filter(MaterialInventory.WhereHouse == warehouse_code).first()
    used_in_moves = db.query(MaterialMove).filter(
        (MaterialMove.WhereHouse == warehouse_code) | (MaterialMove.MoveHouse == warehouse_code)
    ).first()
    if used_in_inventory or used_in_moves:
        raise HTTPException(status_code=400, detail=f"창고 {warehouse_code}은 재고 또는 자재이동에서 사용 중이라 삭제할 수 없습니다.")
    db.delete(existing)
    db.commit()
    return {"ok": True, "WhereHouse": warehouse_code, "message": f"창고 {warehouse_code} 삭제 완료"}


# ---------- 설비(dbo.Machine) 기준정보 관리 ----------
def save_machine(db: Session, payload: MachineSaveRequest) -> dict:
    code = payload.Machine.strip()
    name = payload.Name.strip()
    cycle_type = payload.CycleType.strip()
    if not code or not name or not cycle_type:
        raise HTTPException(status_code=400, detail="설비코드, 설비명, 주기유형을 모두 입력하세요.")
    if not db.query(Factory).filter(Factory.Factory == payload.Factory).first():
        raise HTTPException(status_code=400, detail=f"공장코드가 없습니다. [Factory = {payload.Factory}]")
    line = db.query(Line).filter(Line.Line == payload.Line).first()
    if not line:
        raise HTTPException(status_code=400, detail=f"라인코드가 없습니다. [Line = {payload.Line}]")
    if line.Factory != payload.Factory:
        raise HTTPException(status_code=400, detail=f"선택한 라인은 공장 {line.Factory} 소속입니다. [Line = {payload.Line}]")
    if not db.query(Process).filter(Process.Process == payload.Process).first():
        raise HTTPException(status_code=400, detail=f"공정코드가 없습니다. [Process = {payload.Process}]")

    machine = db.query(Machine).filter(Machine.Machine == code).first()
    if machine is None:
        machine = Machine(Machine=code, StopID=0, Status="WAIT")
        db.add(machine)
    machine.Name = name
    machine.Factory = payload.Factory
    machine.Line = payload.Line
    machine.Process = payload.Process
    machine.CycleType = cycle_type
    machine.Cycle = payload.Cycle
    machine.EventTime = datetime.now()
    machine.EventUser = payload.EventUser.strip() or "SYSTEM"
    db.commit()
    return {"ok": True, "Machine": code, "message": f"설비 {code} 저장 완료"}


def delete_machine(db: Session, machine_code: str) -> dict:
    machine = db.query(Machine).filter(Machine.Machine == machine_code).first()
    if machine is None:
        raise HTTPException(status_code=404, detail=f"삭제할 설비가 없습니다. [Machine = {machine_code}]")
    if machine.Status != "WAIT":
        raise HTTPException(status_code=400, detail=f"설비 {machine_code}은 {machine.Status} 상태라 삭제할 수 없습니다. (WAIT 상태만 가능)")
    if (
        db.query(ProcessResult).filter(ProcessResult.Machine == machine_code).first()
        or db.query(MachineStop).filter(MachineStop.Machine == machine_code).first()
    ):
        raise HTTPException(status_code=400, detail=f"설비 {machine_code}은 공정실적 또는 중지 이력이 있어 삭제할 수 없습니다.")
    db.delete(machine)
    db.commit()
    return {"ok": True, "Machine": machine_code, "message": f"설비 {machine_code} 삭제 완료"}


# ---------- 창고별 자재재고(dbo.MaterialInventory) 관리 ----------
def list_inventory(db: Session, where_house: str = "전체") -> list[dict]:
    wh_val = (where_house or "전체").strip() or "전체"
    materials = {m.Material: m for m in db.query(Material).all()}
    whs = {w.WhereHouse: w for w in db.query(WhereHouse).all()}
    q = db.query(MaterialInventory)
    if wh_val != "전체":
        q = q.filter(MaterialInventory.WhereHouse == wh_val)
    rows = q.order_by(
        MaterialInventory.WhereHouse.asc(),
        MaterialInventory.Material.asc(),
        MaterialInventory.Status.asc(),
    ).all()
    return [
        {
            "WhereHouse": r.WhereHouse,
            "WhereHouseName": whs[r.WhereHouse].Name if r.WhereHouse in whs else r.WhereHouse,
            "WhereHouseType": whs[r.WhereHouse].Type if r.WhereHouse in whs else "",
            "Material": r.Material,
            "MaterialName": materials[r.Material].Name if r.Material in materials else r.Material,
            "Status": r.Status,
            "Qty": r.Qty,
            "EventTime": r.EventTime.isoformat() if r.EventTime else None,
            "EventUser": r.EventUser,
        }
        for r in rows
    ]


def save_inventory(db: Session, payload: MaterialInventorySaveRequest) -> dict:
    wh = payload.WhereHouse.strip()
    mat = payload.Material.strip()
    status = payload.Status.strip()
    user = payload.EventUser.strip() or "SYSTEM"

    if not db.query(WhereHouse).filter(WhereHouse.WhereHouse == wh).first():
        raise HTTPException(status_code=400, detail=f"존재하지 않는 창고코드입니다. [WhereHouse = {wh}]")
    if not db.query(Material).filter(Material.Material == mat).first():
        raise HTTPException(status_code=400, detail=f"존재하지 않는 자재코드입니다. [Material = {mat}]")
    if not db.query(Code).filter(Code.KeyID == "MaterialInventory.Status", Code.Name == status).first():
        raise HTTPException(status_code=400, detail=f"유효하지 않은 재고 상태입니다. [Status = {status}]")

    now = datetime.now()
    existing = (
        db.query(MaterialInventory)
        .filter(
            MaterialInventory.WhereHouse == wh,
            MaterialInventory.Material == mat,
            MaterialInventory.Status == status,
        )
        .first()
    )
    if existing:
        existing.Qty = payload.Qty
        existing.EventTime = now
        existing.EventUser = user
    else:
        db.add(MaterialInventory(
            WhereHouse=wh,
            Material=mat,
            Status=status,
            Qty=payload.Qty,
            EventTime=now,
            EventUser=user,
        ))
    db.commit()
    return {
        "ok": True,
        "WhereHouse": wh,
        "Material": mat,
        "Status": status,
        "Qty": payload.Qty,
        "message": f"자재재고 저장 완료 ({wh} / {mat} / {status} = {payload.Qty})",
    }


def delete_inventory(db: Session, where_house: str, material: str, status: str) -> dict:
    existing = (
        db.query(MaterialInventory)
        .filter(
            MaterialInventory.WhereHouse == where_house,
            MaterialInventory.Material == material,
            MaterialInventory.Status == status,
        )
        .first()
    )
    if not existing:
        raise HTTPException(
            status_code=404,
            detail=f"삭제할 자재재고가 없습니다. [{where_house} / {material} / {status}]",
        )
    db.delete(existing)
    db.commit()
    return {
        "ok": True,
        "WhereHouse": where_house,
        "Material": material,
        "Status": status,
        "message": f"자재재고 삭제 완료 ({where_house} / {material} / {status})",
    }


# ---------- 관리번호별 BOM(dbo.BillOfMaterial) 관리 ----------
def list_bom(db: Session, management: str = "전체") -> list[dict]:
    mgmt_val = (management or "전체").strip() or "전체"
    materials = {m.Material: m for m in db.query(Material).all()}
    procs = {p.Process: p.Name for p in db.query(Process).all()}

    if _is_mssql() and mgmt_val != "전체":
        rows = db.execute(
            text("EXEC dbo.BillOfMaterial_Treeview :Management"),
            {"Management": mgmt_val},
        ).mappings().all()
        return [
            {
                "Management": r["Management"],
                "Seq": r["Seq"],
                "Level": r["Level"],
                "Parents": r["Parents"],
                "Material": r["Material"],
                "MaterialName": r.get("Name") or (materials[r["Material"]].Name if r["Material"] in materials else r["Material"]),
                "MaterialType": r.get("Type") or "",
                "Process": r["Process"],
                "ProcessName": r.get("ProcName") or ("-" if r["Process"] == 0 else str(r["Process"])),
                "Qty": r["Qty"],
                "EventTime": r["EventTime"].isoformat() if r.get("EventTime") else None,
                "EventUser": r.get("EventUser", ""),
            }
            for r in rows
        ]

    q = db.query(BillOfMaterial)
    if mgmt_val != "전체":
        q = q.filter(BillOfMaterial.Management == mgmt_val)
    rows = q.order_by(
        BillOfMaterial.Management.asc(),
        BillOfMaterial.Level.asc(),
        BillOfMaterial.Seq.asc(),
    ).all()
    return [
        {
            "Management": r.Management,
            "Seq": r.Seq,
            "Level": r.Level,
            "Parents": r.Parents,
            "Material": r.Material,
            "MaterialName": materials[r.Material].Name if r.Material in materials else r.Material,
            "MaterialType": materials[r.Material].Type if r.Material in materials else "",
            "Process": r.Process,
            "ProcessName": procs.get(r.Process, "-" if r.Process == 0 else str(r.Process)),
            "Qty": r.Qty,
            "EventTime": r.EventTime.isoformat() if r.EventTime else None,
            "EventUser": r.EventUser,
        }
        for r in rows
    ]


def save_bom(db: Session, payload: BomSaveRequest) -> dict:
    mgmt = payload.Management.strip()
    parents = payload.Parents.strip()
    mat = payload.Material.strip()
    user = payload.EventUser.strip() or "SYSTEM"

    mat_row = db.query(Material).filter(Material.Material == mat).first()
    proc_row = db.query(Process).filter(Process.Process == payload.Process).first() if payload.Process else None

    if _is_mssql():
        _exec_sp(
            db,
            """EXEC dbo.BillOfMaterial_Save
                :Management, :Seq, :Level, :Parents, :Material,
                :Name, :Type, :Process, :ProcName, :Qty,
                :EventTime, :EventUser""",
            {
                "Management": mgmt,
                "Seq": payload.Seq,
                "Level": payload.Level,
                "Parents": parents,
                "Material": mat,
                "Name": mat_row.Name if mat_row else "",
                "Type": mat_row.Type if mat_row else "",
                "Process": payload.Process,
                "ProcName": proc_row.Name if proc_row else "",
                "Qty": payload.Qty,
                "EventTime": datetime.now(),
                "EventUser": user,
            },
        )
        return {
            "ok": True,
            "Management": mgmt,
            "Seq": payload.Seq,
            "message": f"BOM 저장 완료 ({mgmt} / Seq={payload.Seq})",
        }

    now = datetime.now()
    existing = (
        db.query(BillOfMaterial)
        .filter(BillOfMaterial.Management == mgmt, BillOfMaterial.Seq == payload.Seq)
        .first()
    )
    if existing:
        existing.Level = payload.Level
        existing.Parents = parents
        existing.Material = mat
        existing.Process = payload.Process
        existing.Qty = payload.Qty
        existing.EventTime = now
        existing.EventUser = user
    else:
        db.add(BillOfMaterial(
            Management=mgmt,
            Seq=payload.Seq,
            Level=payload.Level,
            Parents=parents,
            Material=mat,
            Process=payload.Process,
            Qty=payload.Qty,
            EventTime=now,
            EventUser=user,
        ))
    db.commit()
    return {
        "ok": True,
        "Management": mgmt,
        "Seq": payload.Seq,
        "message": f"BOM 저장 완료 ({mgmt} / Seq={payload.Seq})",
    }


def delete_bom(db: Session, management: str, seq: int) -> dict:
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.BillOfMaterial_Delete :Management, :Seq",
            {"Management": management, "Seq": seq},
        )
        return {
            "ok": True,
            "Management": management,
            "Seq": seq,
            "message": f"BOM 삭제 완료 ({management} / Seq={seq})",
        }

    existing = (
        db.query(BillOfMaterial)
        .filter(BillOfMaterial.Management == management, BillOfMaterial.Seq == seq)
        .first()
    )
    if not existing:
        raise HTTPException(
            status_code=404,
            detail=f"BillOfMaterial_Delete : 삭제 에러 발생[Management={management}, Seq={seq}]",
        )
    db.delete(existing)
    db.commit()
    return {
        "ok": True,
        "Management": management,
        "Seq": seq,
        "message": f"BOM 삭제 완료 ({management} / Seq={seq})",
    }


# ---------- 자재이동(dbo.MaterialMove) ----------
def get_bom_materials_for_move(
    db: Session,
    where_house: str,
    move_house: str,
    management: str,
    status: str = "정상",
) -> list[dict]:
    bom_rows = (
        db.query(BillOfMaterial)
        .filter(BillOfMaterial.Management == management)
        .order_by(BillOfMaterial.Level.asc(), BillOfMaterial.Seq.asc())
        .all()
    )
    materials = {m.Material: m for m in db.query(Material).all()}
    procs = {p.Process: p.Name for p in db.query(Process).all()}

    from_inv = {
        r.Material: r.Qty
        for r in db.query(MaterialInventory).filter(
            MaterialInventory.WhereHouse == where_house,
            MaterialInventory.Status == status,
        ).all()
    }
    to_inv = {
        r.Material: r.Qty
        for r in db.query(MaterialInventory).filter(
            MaterialInventory.WhereHouse == move_house,
            MaterialInventory.Status == status,
        ).all()
    }

    result = []
    for b in bom_rows:
        m = materials.get(b.Material)
        if not m or (m.Type or "").strip().upper() != "ROH":
            continue
        result.append({
            "Management": b.Management,
            "Seq": b.Seq,
            "Level": b.Level,
            "Parents": b.Parents,
            "Material": b.Material,
            "MaterialName": m.Name if m else b.Material,
            "MaterialType": m.Type if m else "",
            "Process": b.Process,
            "ProcessName": procs.get(b.Process, "-" if b.Process == 0 else str(b.Process)),
            "BomQty": b.Qty,
            "FromQty": int(from_inv.get(b.Material, 0)),
            "ToQty": int(to_inv.get(b.Material, 0)),
            "MoveQty": 0,
        })
    return result


def execute_material_moves(db: Session, payload: MaterialMoveExecuteRequest) -> dict:
    from_wh = payload.WhereHouse.strip()
    to_wh = payload.MoveHouse.strip()
    status = (payload.Status or "정상").strip()
    move_status = (payload.MoveStatus or "정상").strip()
    user = (payload.EventUser or "SYSTEM").strip() or "SYSTEM"

    if from_wh == to_wh:
        raise HTTPException(status_code=400, detail="이동전 창고와 이동후 창고는 서로 달라야 합니다.")

    now = datetime.now()
    saved = 0
    errors: list[dict] = []

    for idx, item in enumerate(payload.items, start=1):
        mat = item.Material.strip()
        qty = int(item.Qty)
        if qty <= 0:
            continue
        try:
            if _is_mssql():
                _exec_sp(
                    db,
                    """EXEC dbo.MaterialMove_Moving
                        :Material, :Qty, :WhereHouse, :Status,
                        :MoveHouse, :MoveStatus, :EventTime, :EventUser""",
                    {
                        "Material": mat,
                        "Qty": qty,
                        "WhereHouse": from_wh,
                        "Status": status,
                        "MoveHouse": to_wh,
                        "MoveStatus": move_status,
                        "EventTime": now,
                        "EventUser": user,
                    },
                )
            else:
                # SQLite 데모 호환 로직 (dbo.MaterialMove_Moving 동일 규칙)
                if not db.query(WhereHouse).filter(WhereHouse.WhereHouse == from_wh).first():
                    raise HTTPException(status_code=400, detail=f"이동전 창고({from_wh}) 정보가 없습니다.")
                if not db.query(WhereHouse).filter(WhereHouse.WhereHouse == to_wh).first():
                    raise HTTPException(status_code=400, detail=f"이동후 창고({to_wh}) 정보가 없습니다.")

                src = (
                    db.query(MaterialInventory)
                    .filter(
                        MaterialInventory.WhereHouse == from_wh,
                        MaterialInventory.Material == mat,
                        MaterialInventory.Status == status,
                    )
                    .first()
                )
                prev_qty = src.Qty if src else 0
                if status in ("정상", "폐기") and prev_qty < qty:
                    raise HTTPException(
                        status_code=400,
                        detail=f"{from_wh} 창고에 {mat} 재고({prev_qty})가 이동수량({qty})보다 작습니다.",
                    )

                db.add(MaterialMove(
                    MoveTime=now,
                    Material=mat,
                    Qty=str(qty),
                    WhereHouse=from_wh,
                    Status=status,
                    MoveHouse=to_wh,
                    MoveStatus=move_status,
                    EventTime=now,
                    EventUser=user,
                ))
                if status in ("정상", "폐기"):
                    if src:
                        src.Qty -= qty
                        src.EventTime = now
                        src.EventUser = user
                    else:
                        db.add(MaterialInventory(
                            WhereHouse=from_wh, Material=mat, Status=status, Qty=-qty, EventTime=now, EventUser=user
                        ))
                if move_status != "소진":
                    dst = (
                        db.query(MaterialInventory)
                        .filter(
                            MaterialInventory.WhereHouse == to_wh,
                            MaterialInventory.Material == mat,
                            MaterialInventory.Status == move_status,
                        )
                        .first()
                    )
                    if dst:
                        dst.Qty += qty
                        dst.EventTime = now
                        dst.EventUser = user
                    else:
                        db.add(MaterialInventory(
                            WhereHouse=to_wh, Material=mat, Status=move_status, Qty=qty, EventTime=now, EventUser=user
                        ))
                db.commit()
            saved += 1
        except HTTPException as exc:
            db.rollback()
            errors.append({"row": idx, "Material": mat, "Qty": qty, "error": str(exc.detail)})
        except Exception as exc:
            db.rollback()
            errors.append({"row": idx, "Material": mat, "Qty": qty, "error": str(exc)})

    return {
        "ok": len(errors) == 0,
        "WhereHouse": from_wh,
        "MoveHouse": to_wh,
        "Management": payload.Management,
        "saved": saved,
        "failed": len(errors),
        "errors": errors,
        "message": f"자재이동 완료 ({from_wh} → {to_wh}): 성공 {saved}건 / 실패 {len(errors)}건",
    }


# ---------- 입고처리 (통합창고) ----------
RECEIPT_WAREHOUSE_NAME = "통합창고"


def _receipt_warehouse(db: Session) -> WhereHouse:
    warehouse = (
        db.query(WhereHouse)
        .filter(WhereHouse.Name == RECEIPT_WAREHOUSE_NAME)
        .order_by(WhereHouse.WhereHouse.asc())
        .first()
    )
    if warehouse is None:
        raise HTTPException(
            status_code=400,
            detail=f"창고 관리에 이름이 '{RECEIPT_WAREHOUSE_NAME}'인 창고가 없어 입고할 수 없습니다.",
        )
    return warehouse


def get_receipt_materials(db: Session, management: str) -> dict:
    """기종 BOM의 원자재(ROH)를 자재별로 합산하고 통합창고의 정상 재고를 함께 반환한다."""
    warehouse = _receipt_warehouse(db)
    procs = {p.Process: p.Name for p in db.query(Process).all()}
    stock = dict(
        db.query(MaterialInventory.Material, MaterialInventory.Qty)
        .filter(MaterialInventory.WhereHouse == warehouse.WhereHouse, MaterialInventory.Status == "정상")
        .all()
    )
    rows = (
        db.query(BillOfMaterial, Material)
        .join(Material, Material.Material == BillOfMaterial.Material)
        .filter(BillOfMaterial.Management == management)
        .order_by(BillOfMaterial.Seq.asc())
        .all()
    )
    items: dict[str, dict] = {}
    for bom, material in rows:
        if (material.Type or "").strip().upper() != "ROH":
            continue
        # 같은 자재가 여러 공정에 투입되면 소요량을 합쳐야 재고와의 차이를 한 번만 계산한다.
        item = items.setdefault(material.Material, {
            "Material": material.Material,
            "MaterialName": material.Name,
            "Processes": [],
            "BomQty": 0,
            "StockQty": int(stock.get(material.Material, 0)),
        })
        item["BomQty"] += bom.Qty
        process_name = procs.get(bom.Process, str(bom.Process))
        if bom.Process != 0 and process_name not in item["Processes"]:
            item["Processes"].append(process_name)
    return {
        "WhereHouse": warehouse.WhereHouse,
        "WhereHouseName": warehouse.Name,
        "Management": management,
        "items": list(items.values()),
    }


def receive_materials(db: Session, payload: MaterialReceiptRequest) -> dict:
    """통합창고에 자재를 입고한다. 한 건이라도 실패하면 전체를 취소한다."""
    warehouse = _receipt_warehouse(db)
    user = payload.EventUser.strip() or "SYSTEM"
    required = {item.Material.strip(): item.Qty for item in payload.items}
    if len(required) != len(payload.items):
        raise HTTPException(status_code=400, detail="같은 자재가 중복되어 있습니다.")
    allowed = {item["Material"] for item in get_receipt_materials(db, payload.Management)["items"]}
    unknown = [material for material in required if material not in allowed]
    if unknown:
        raise HTTPException(
            status_code=400, detail=f"{payload.Management} BOM의 원자재가 아닙니다: {', '.join(unknown)}"
        )

    now = current_time(db)
    received: list[dict] = []
    try:
        for material, qty in required.items():
            # 화면을 연 뒤 재고가 바뀌었을 수 있으므로 저장 시점의 재고를 잠그고 차이를 계산한다.
            inventory = (
                db.query(MaterialInventory)
                .with_hint(MaterialInventory, "WITH (UPDLOCK, HOLDLOCK)", "mssql")
                .filter(
                    MaterialInventory.WhereHouse == warehouse.WhereHouse,
                    MaterialInventory.Material == material,
                    MaterialInventory.Status == "정상",
                )
                .populate_existing()
                .first()
            )
            stock = inventory.Qty if inventory else 0
            receipt_qty = qty if payload.Mode == "전체" else max(qty - stock, 0)
            if receipt_qty <= 0:
                continue
            if _is_mssql():
                db.execute(
                    text("EXEC dbo.MaterialInventory_Create :WhereHouse, :Material, :Status, :Qty, :EventUser"),
                    {
                        "WhereHouse": warehouse.WhereHouse,
                        "Material": material,
                        "Status": "정상",
                        "Qty": receipt_qty,
                        "EventUser": user,
                    },
                )
            else:
                # SQLite 데모 호환 로직 (dbo.MaterialInventory_Create 동일 규칙)
                if warehouse.Type != "원자재창고":
                    raise HTTPException(
                        status_code=400, detail=f"입고는 원자재창고에서만 가능합니다. [Type = {warehouse.Type}]"
                    )
                db.add(MaterialMove(
                    MoveTime=now, Material=material, Qty=str(receipt_qty), WhereHouse="", Status="입고",
                    MoveHouse=warehouse.WhereHouse, MoveStatus="정상", EventTime=now, EventUser=user,
                ))
                if inventory:
                    inventory.Qty += receipt_qty
                    inventory.EventTime = now
                    inventory.EventUser = user
                else:
                    db.add(MaterialInventory(
                        WhereHouse=warehouse.WhereHouse, Material=material, Status="정상", Qty=receipt_qty,
                        EventTime=now, EventUser=user,
                    ))
            received.append({"Material": material, "Qty": receipt_qty, "StockQty": stock + receipt_qty})
        db.commit()
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"입고처리를 취소했습니다: {exc}") from exc

    total = sum(row["Qty"] for row in received)
    return {
        "ok": True,
        "WhereHouse": warehouse.WhereHouse,
        "Management": payload.Management,
        "received": received,
        "total": total,
        "message": (
            f"{warehouse.Name} 입고 완료: 자재 {len(received)}종, 총 {total:,}개"
            if received else "재고가 충분하여 입고할 자재가 없습니다."
        ),
    }


def list_material_moves(db: Session, limit: int = 50) -> list[dict]:
    whs = {w.WhereHouse: w.Name for w in db.query(WhereHouse).all()}
    mats = {m.Material: m.Name for m in db.query(Material).all()}
    rows = (
        db.query(MaterialMove)
        .order_by(MaterialMove.MoveID.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "MoveID": r.MoveID,
            "MoveTime": r.MoveTime.isoformat() if r.MoveTime else None,
            "Material": r.Material,
            "MaterialName": mats.get(r.Material, r.Material),
            "Qty": r.Qty,
            "WhereHouse": r.WhereHouse,
            "WhereHouseName": whs.get(r.WhereHouse, r.WhereHouse),
            "Status": r.Status,
            "MoveHouse": r.MoveHouse,
            "MoveHouseName": whs.get(r.MoveHouse, r.MoveHouse),
            "MoveStatus": r.MoveStatus,
            "EventUser": r.EventUser,
        }
        for r in rows
    ]


# ---------- 기종별 사양입력(dbo.ManagementSpec) 관리 ----------
def validate_management_spec_value(spec_row: Spec | None, value: str | None, spec_code: int) -> None:
    spec_type = str(spec_row.Type if spec_row else "").strip()
    selected_value = str(value or "").strip()
    if spec_type in {"선택", "3"} and (not selected_value or selected_value == "선택"):
        raise HTTPException(
            status_code=400,
            detail=f"사양 {spec_code}({spec_row.Name})의 지정값을 선택하세요.",
        )


def list_management_specs(
    db: Session,
    management: str,
    process: int | None = None,
    include_template: bool = False,
) -> list[dict]:
    mgmt = (management or "").strip()
    specs = {s.Spec: s for s in db.query(Spec).all()}
    procs = {p.Process: p.Name for p in db.query(Process).all()}

    q = db.query(ManagementSpec).filter(ManagementSpec.Management == mgmt)
    if process is not None:
        q = q.filter(ManagementSpec.Process == process)
    rows = q.order_by(ManagementSpec.Process.asc(), ManagementSpec.Spec.asc()).all()

    if include_template and process is None:
        now = datetime.now()
        existing_specs = {r.Spec for r in rows}
        template_rows = [
            {
                "Management": mgmt,
                "Process": 0,
                "ProcName": "",
                "Spec": s.Spec,
                "SpecName": s.Name,
                "SpecType": s.Type,
                "COMBO": s.COMBO,
                "Value": "",
                "Min": 0.0,
                "Max": 0.0,
                "EventTime": now.isoformat(),
                "EventUser": "SYSTEM",
                "IsTemplate": True,
            }
            for s in db.query(Spec).order_by(Spec.Spec.asc()).all()
            if s.Spec not in existing_specs
        ]
    else:
        template_rows = []

    result = [
        {
            "Management": r.Management,
            "Process": r.Process,
            "ProcName": procs.get(r.Process, str(r.Process)),
            "Spec": r.Spec,
            "SpecName": specs[r.Spec].Name if r.Spec in specs else str(r.Spec),
            "SpecType": specs[r.Spec].Type if r.Spec in specs else "",
            "COMBO": specs[r.Spec].COMBO if r.Spec in specs else "",
            "Value": r.Value,
            "Min": float(r.Min),
            "Max": float(r.Max),
            "EventTime": r.EventTime.isoformat() if r.EventTime else None,
            "EventUser": r.EventUser,
            "IsTemplate": False,
        }
        for r in rows
    ]
    result.extend(template_rows)
    result.sort(key=lambda r: (r["Process"], r["Spec"]))
    return result


def _resolve_management_field(spec_code: int, spec_name: str) -> str | None:
    name_l = (spec_name or "").lower()
    if "메모리" in name_l or "memory" in name_l:
        return "Memory"
    if "pcb" in name_l:
        return "PCB"
    if "렌즈" in name_l or "lens" in name_l:
        return "Lens"
    if "배터리" in name_l or "battery" in name_l:
        return "Battery"
    if "cpu" in name_l:
        return "CPU"
    if "디스플레이" in name_l or "display" in name_l or "패널" in name_l or "screen" in name_l or "화면" in name_l:
        return "Screen"
    fallback = {
        1: "Memory", 100: "Memory",
        2: "PCB", 101: "PCB",
        3: "Lens", 102: "Lens", 103: "Lens",
        4: "Battery", 104: "Battery",
        5: "Screen", 6: "Screen", 105: "Screen", 106: "Screen",
    }
    return fallback.get(spec_code)


def _sync_management_from_specs(
    db: Session,
    mgmt: str,
    spec_code: int,
    spec_name: str,
    user: str,
) -> tuple[str | None, str | None]:
    field = _resolve_management_field(spec_code, spec_name)
    if not field:
        return None, None

    specs_map = {s.Spec: s.Name for s in db.query(Spec).all()}
    spec_rows = (
        db.query(ManagementSpec)
        .filter(ManagementSpec.Management == mgmt)
        .order_by(ManagementSpec.Process.asc(), ManagementSpec.Spec.asc())
        .all()
    )
    matched_values = [
        str(r.Value).strip()
        for r in spec_rows
        if _resolve_management_field(r.Spec, specs_map.get(r.Spec, "")) == field
        and r.Value is not None
        and str(r.Value).strip() != ""
    ]
    if not matched_values:
        return None, None

    combined = " ".join(matched_values)[:50]
    mgmt_row = db.query(Management).filter(Management.Management == mgmt).first()
    if not mgmt_row:
        return None, None

    setattr(mgmt_row, field, combined)
    mgmt_row.EventTime = datetime.now()
    mgmt_row.EventUser = user
    db.commit()
    return field, combined


def save_management_spec(db: Session, payload: ManagementSpecSaveRequest) -> dict:
    mgmt = payload.Management.strip()
    user = (payload.EventUser or "SYSTEM").strip() or "SYSTEM"
    val = str(payload.Value if payload.Value is not None else "").strip()

    proc_row = db.query(Process).filter(Process.Process == payload.Process).first()
    spec_row = db.query(Spec).filter(Spec.Spec == payload.Spec).first()
    validate_management_spec_value(spec_row, val, payload.Spec)

    if _is_mssql():
        _exec_sp(
            db,
            """EXEC dbo.ManagementSpec_Save
                :Management, :Process, :ProcName, :Spec, :Name,
                :Type, :Combo, :Value, :Min, :Max, :EventTime, :EventUser""",
            {
                "Management": mgmt,
                "Process": payload.Process,
                "ProcName": proc_row.Name if proc_row else "",
                "Spec": payload.Spec,
                "Name": spec_row.Name if spec_row else "",
                "Type": spec_row.Type if spec_row else "",
                "Combo": spec_row.COMBO if spec_row else "",
                "Value": val,
                "Min": str(payload.Min),
                "Max": str(payload.Max),
                "EventTime": datetime.now(),
                "EventUser": user,
            },
        )
        synced_field, synced_val = _sync_management_from_specs(
            db, mgmt, payload.Spec, spec_row.Name if spec_row else "", user
        )
        sync_note = f" → 기종정보 {synced_field}={synced_val}" if synced_field else ""
        return {
            "ok": True,
            "Management": mgmt,
            "Process": payload.Process,
            "Spec": payload.Spec,
            "SyncedField": synced_field,
            "SyncedValue": synced_val,
            "message": f"사양 저장 완료 ({mgmt} / 공정 {payload.Process} / 사양 {payload.Spec}){sync_note}",
        }

    if not db.query(Management).filter(Management.Management == mgmt).first():
        raise HTTPException(status_code=400, detail=f"ManagementSpec_Save : 관리번호 지정 오류[Management = {mgmt}]")
    if not proc_row:
        raise HTTPException(status_code=400, detail=f"ManagementSpec_Save : 공정 코드 지정 오류[Process = {payload.Process}]")
    if not spec_row:
        raise HTTPException(status_code=400, detail=f"ManagementSpec_Save : Spec 코드 지정 오류[Spec = {payload.Spec}]")

    now = datetime.now()
    existing = (
        db.query(ManagementSpec)
        .filter(
            ManagementSpec.Management == mgmt,
            ManagementSpec.Process == payload.Process,
            ManagementSpec.Spec == payload.Spec,
        )
        .first()
    )
    if existing:
        existing.Value = val
        existing.Min = payload.Min
        existing.Max = payload.Max
        existing.EventTime = now
        existing.EventUser = user
    else:
        db.add(ManagementSpec(
            Management=mgmt,
            Process=payload.Process,
            Spec=payload.Spec,
            Value=val,
            Min=payload.Min,
            Max=payload.Max,
            EventTime=now,
            EventUser=user,
        ))
    db.commit()
    synced_field, synced_val = _sync_management_from_specs(
        db, mgmt, payload.Spec, spec_row.Name if spec_row else "", user
    )
    sync_note = f" → 기종정보 {synced_field}={synced_val}" if synced_field else ""
    return {
        "ok": True,
        "Management": mgmt,
        "Process": payload.Process,
        "Spec": payload.Spec,
        "SyncedField": synced_field,
        "SyncedValue": synced_val,
        "message": f"사양 저장 완료 ({mgmt} / 공정 {payload.Process} / 사양 {payload.Spec}){sync_note}",
    }


def delete_management_spec(db: Session, management: str, process: int, spec: int) -> dict:
    if _is_mssql():
        _exec_sp(
            db,
            "EXEC dbo.ManagementSpec_Delete :Management, :Process, :Spec",
            {"Management": management, "Process": process, "Spec": spec},
        )
        return {
            "ok": True,
            "Management": management,
            "Process": process,
            "Spec": spec,
            "message": f"사양 삭제 완료 ({management} / 공정 {process} / 사양 {spec})",
        }

    existing = (
        db.query(ManagementSpec)
        .filter(
            ManagementSpec.Management == management,
            ManagementSpec.Process == process,
            ManagementSpec.Spec == spec,
        )
        .first()
    )
    if not existing:
        raise HTTPException(
            status_code=404,
            detail=f"ManagementSpec_Delete : 삭제 에러 발생[Management={management}, Process={process}, Spec={spec}]",
        )
    db.delete(existing)
    db.commit()
    return {
        "ok": True,
        "Management": management,
        "Process": process,
        "Spec": spec,
        "message": f"사양 삭제 완료 ({management} / 공정 {process} / 사양 {spec})",
    }


# ---------- SQLite 데모 시드 (실제 MESDB 기준정보 반영) ----------
def seed_sqlite_demo_data(db: Session) -> None:
    if db.query(Factory).count() > 0:
        return

    now = datetime.now()
    today = date.today()

    db.add_all([
        Code(KeyID="Process.Type", Code=1, Name="작업공정", EventTime=now, EventUser="이승훈"),
        Code(KeyID="Process.Type", Code=2, Name="검사공정", EventTime=now, EventUser="이승훈"),
        Code(KeyID="Process.Work", Code=1, Name="시작/완료", EventTime=now, EventUser="이승훈"),
        Code(KeyID="Process.Work", Code=2, Name="완료", EventTime=now, EventUser="이승훈"),
        Code(KeyID="MaterialInventory.Status", Code=1, Name="정상", EventTime=now, EventUser="이승훈"),
        Code(KeyID="MaterialInventory.Status", Code=2, Name="예약", EventTime=now, EventUser="이승훈"),
        Code(KeyID="MaterialInventory.Status", Code=3, Name="폐기", EventTime=now, EventUser="이승훈"),
        Code(KeyID="MaterialMove.Status", Code=1, Name="정상", EventTime=now, EventUser="이승훈"),
        Code(KeyID="MaterialMove.Status", Code=2, Name="소진", EventTime=now, EventUser="이승훈"),
        Code(KeyID="MaterialMove.Status", Code=3, Name="폐기", EventTime=now, EventUser="이승훈"),
        Code(KeyID="MaterialMove.Status", Code=4, Name="취소", EventTime=now, EventUser="이승훈"),
        Code(KeyID="MaterialMove.Status", Code=5, Name="입고", EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        Factory(Factory=1, Name="수원1공장", EventTime=now, EventUser="이승훈"),
        Factory(Factory=2, Name="수원2공장", EventTime=now, EventUser="이승훈"),
        Factory(Factory=3, Name="부산1공장", EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        Line(Line=11, Factory=1, Name="수원1공장1Line", EventTime=now, EventUser="이승훈"),
        Line(Line=12, Factory=1, Name="수원1공장2Line", EventTime=now, EventUser="이승훈"),
        Line(Line=21, Factory=2, Name="수원2공장1Line", EventTime=now, EventUser="이승훈"),
        Line(Line=31, Factory=3, Name="부산1공장1Line", EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        Employee(Employee=1, Name="이승훈", Process=0, Status="정상", EventTime=now, EventUser="이승훈"),
        Employee(Employee=2, Name="심현식", Process=0, Status="정상", EventTime=now, EventUser="이승훈"),
        Employee(Employee=3, Name="김정연", Process=0, Status="정상", EventTime=now, EventUser="이승훈"),
        Employee(Employee=4, Name="정민경", Process=0, Status="정상", EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        Process(Process=10, Name="투입", Work="시작/완료", Type="작업공정", MachineFlag="N", EventTime=now, EventUser="이승훈"),
        Process(Process=20, Name="기판외관검사", Work="완료", Type="검사공정", MachineFlag="Y", EventTime=now, EventUser="오희동"),
        Process(Process=30, Name="렌즈조립1", Work="시작/완료", Type="작업공정", MachineFlag="Y", EventTime=now, EventUser="이승훈"),
        Process(Process=40, Name="렌즈외관검사", Work="완료", Type="검사공정", MachineFlag="Y", EventTime=now, EventUser="이승훈"),
        Process(Process=50, Name="배터리조립", Work="시작/완료", Type="작업공정", MachineFlag="Y", EventTime=now, EventUser="이승훈"),
        Process(Process=60, Name="배터리외관검사", Work="완료", Type="검사공정", MachineFlag="Y", EventTime=now, EventUser="이승훈"),
        Process(Process=70, Name="외관조립1", Work="시작/완료", Type="작업공정", MachineFlag="Y", EventTime=now, EventUser="이승훈"),
        Process(Process=80, Name="외관검사", Work="완료", Type="검사공정", MachineFlag="Y", EventTime=now, EventUser="이승훈"),
        Process(Process=90, Name="포장", Work="완료", Type="작업공정", MachineFlag="N", EventTime=now, EventUser="홍길동"),
    ])
    db.add_all([
        Routing(Routing=100, Name="표준생산", EventTime=now, EventUser="이승훈"),
        Routing(Routing=1000, Name="특화생산", EventTime=now, EventUser="이승훈"),
        Routing(Routing=1100, Name="보급생산", EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        RoutingProcess(RoutingNo=101, Routing=100, Process=10, Work="완료", PrevNo=0, NextNo=102, ReworkNo=0, PlanLeadTime=5, EventTime=now, EventUser="이승훈"),
        RoutingProcess(RoutingNo=102, Routing=100, Process=20, Work="완료", PrevNo=101, NextNo=103, ReworkNo=101, PlanLeadTime=10, EventTime=now, EventUser="이승훈"),
        RoutingProcess(RoutingNo=103, Routing=100, Process=30, Work="시작", PrevNo=102, NextNo=104, ReworkNo=0, PlanLeadTime=15, EventTime=now, EventUser="이승훈"),
        RoutingProcess(RoutingNo=104, Routing=100, Process=30, Work="완료", PrevNo=103, NextNo=105, ReworkNo=0, PlanLeadTime=20, EventTime=now, EventUser="이승훈"),
        RoutingProcess(RoutingNo=105, Routing=100, Process=40, Work="완료", PrevNo=104, NextNo=106, ReworkNo=103, PlanLeadTime=25, EventTime=now, EventUser="이승훈"),
        RoutingProcess(RoutingNo=106, Routing=100, Process=50, Work="시작", PrevNo=105, NextNo=107, ReworkNo=0, PlanLeadTime=30, EventTime=now, EventUser="이승훈"),
        RoutingProcess(RoutingNo=107, Routing=100, Process=50, Work="완료", PrevNo=106, NextNo=108, ReworkNo=0, PlanLeadTime=35, EventTime=now, EventUser="이승훈"),
        RoutingProcess(RoutingNo=108, Routing=100, Process=60, Work="완료", PrevNo=107, NextNo=109, ReworkNo=106, PlanLeadTime=40, EventTime=now, EventUser="이승훈"),
        RoutingProcess(RoutingNo=109, Routing=100, Process=70, Work="시작", PrevNo=108, NextNo=110, ReworkNo=0, PlanLeadTime=45, EventTime=now, EventUser="이승훈"),
        RoutingProcess(RoutingNo=110, Routing=100, Process=70, Work="완료", PrevNo=109, NextNo=111, ReworkNo=0, PlanLeadTime=50, EventTime=now, EventUser="이승훈"),
        RoutingProcess(RoutingNo=111, Routing=100, Process=80, Work="완료", PrevNo=110, NextNo=112, ReworkNo=109, PlanLeadTime=55, EventTime=now, EventUser="이승훈"),
        RoutingProcess(RoutingNo=112, Routing=100, Process=90, Work="완료", PrevNo=111, NextNo=99999, ReworkNo=0, PlanLeadTime=60, EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        Alarm(Alarm="A001", Name="기판 출력 검사", EventTime=now, EventUser="이승훈"),
        Alarm(Alarm="A003", Name="렌즈 해상도 검사", EventTime=now, EventUser="이승훈"),
        Alarm(Alarm="A007", Name="배터리 용량 검사", EventTime=now, EventUser="이승훈"),
        Alarm(Alarm="A008", Name="배터리 전압 검사", EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        Defect(Defect="D001", Name="기판 부품 누락", Process=20, SortSeq=1, EventTime=now, EventUser="이승훈"),
        Defect(Defect="D002", Name="기판 찌그러짐", Process=20, SortSeq=2, EventTime=now, EventUser="이승훈"),
        Defect(Defect="D008", Name="렌즈 이물질 존재", Process=40, SortSeq=8, EventTime=now, EventUser="이승훈"),
        Defect(Defect="D013", Name="렌즈 스크레치 존재", Process=40, SortSeq=13, EventTime=now, EventUser="이승훈"),
        Defect(Defect="D014", Name="배터리 무게 미스", Process=60, SortSeq=14, EventTime=now, EventUser="이승훈"),
        Defect(Defect="D019", Name="외관 스크레치 존재", Process=80, SortSeq=19, EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        Spec(Spec=1, Name="메모리 용량", Type="숫자", COMBO="없음", EventTime=now, EventUser="이승훈"),
        Spec(Spec=2, Name="PCB 종류", Type="선택", COMBO="HDI,SLP", EventTime=now, EventUser="이승훈"),
        Spec(Spec=3, Name="렌즈 종류", Type="선택", COMBO="SINGLE,DUAL,TRIPLE,QUAD", EventTime=now, EventUser="이승훈"),
        Spec(Spec=4, Name="배터리 용량", Type="숫자", COMBO="없음", EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        Management(Management="HP0001", Name="핸드폰 A1", Routing=100, Customer="삼성", Memory="128G", PCB="HDI", Lens="SINGLE", Battery="4000mAh", CPU="Snapdragon", Screen="6.1", LotSize=100, EventTime=now, EventUser="이승훈"),
        Management(Management="HP0002", Name="핸드폰 A2", Routing=100, Customer="삼성", Memory="256G", PCB="HDI", Lens="DUAL", Battery="4000mAh", CPU="Snapdragon", Screen="6.1", LotSize=100, EventTime=now, EventUser="이승훈"),
        Management(Management="AP0001", Name="스마트폰 P1", Routing=100, Customer="애플", Memory="256G", PCB="HDI", Lens="DUAL", Battery="4000mAh", CPU="A16", Screen="6.1", LotSize=50, EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        Machine(Machine="PI001", Name="기판외관검사기 1호", Factory=1, Line=11, Process=20, CycleType="w", Cycle=1, StopID=0, Status="RUN", EventTime=now, EventUser="이승훈"),
        Machine(Machine="LA001", Name="렌즈조립기 1호", Factory=1, Line=11, Process=30, CycleType="w", Cycle=1, StopID=0, Status="RUN", EventTime=now, EventUser="이승훈"),
        Machine(Machine="LI001", Name="렌즈외관검사기 1호", Factory=1, Line=11, Process=40, CycleType="w", Cycle=1, StopID=0, Status="WAIT", EventTime=now, EventUser="이승훈"),
        Machine(Machine="BA001", Name="배터리조립기 1호", Factory=1, Line=11, Process=50, CycleType="w", Cycle=1, StopID=0, Status="WAIT", EventTime=now, EventUser="이승훈"),
        Machine(Machine="BA002", Name="배터리조립기 2호", Factory=2, Line=21, Process=50, CycleType="w", Cycle=1, StopID=0, Status="STOP", EventTime=now, EventUser="이승훈"),
        Machine(Machine="EA001", Name="외관조립기 1호", Factory=3, Line=31, Process=70, CycleType="w", Cycle=1, StopID=0, Status="RUN", EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        WhereHouse(WhereHouse="W00", Name="통합창고", Type="원자재창고", Factory=0, Line=0, EventTime=now, EventUser="이승훈"),
        WhereHouse(WhereHouse="W11", Name="1공장 1라인", Type="현장창고", Factory=1, Line=11, EventTime=now, EventUser="이승훈"),
        WhereHouse(WhereHouse="W21", Name="2공장 1라인", Type="현장창고", Factory=2, Line=21, EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        Material(Material="MEM0001", Name="메모리 128G", Type="자재", EventTime=now, EventUser="이승훈"),
        Material(Material="PCB0001", Name="PCB HDI", Type="자재", EventTime=now, EventUser="이승훈"),
        Material(Material="LENS0001", Name="렌즈 SINGLE", Type="자재", EventTime=now, EventUser="이승훈"),
        Material(Material="BAT0001", Name="배터리 4000mAh", Type="자재", EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        MaterialInventory(WhereHouse="W00", Material="MEM0001", Status="정상", Qty=1500, EventTime=now, EventUser="이승훈"),
        MaterialInventory(WhereHouse="W00", Material="PCB0001", Status="정상", Qty=1200, EventTime=now, EventUser="이승훈"),
        MaterialInventory(WhereHouse="W11", Material="LENS0001", Status="정상", Qty=480, EventTime=now, EventUser="이승훈"),
        MaterialInventory(WhereHouse="W11", Material="BAT0001", Status="정상", Qty=320, EventTime=now, EventUser="이승훈"),
    ])
    db.add_all([
        BillOfMaterial(Management="HP0001", Seq=1, Level=1, Parents="HP0001", Material="HP0001", Process=0, Qty=1, EventTime=now, EventUser="이승훈"),
        BillOfMaterial(Management="HP0001", Seq=2, Level=2, Parents="HP0001", Material="ASSY0001", Process=10, Qty=1, EventTime=now, EventUser="이승훈"),
        BillOfMaterial(Management="HP0001", Seq=3, Level=3, Parents="ASSY0001", Material="MEM0001", Process=10, Qty=1, EventTime=now, EventUser="이승훈"),
        BillOfMaterial(Management="HP0001", Seq=4, Level=3, Parents="ASSY0001", Material="PCB0001", Process=10, Qty=1, EventTime=now, EventUser="이승훈"),
        BillOfMaterial(Management="HP0001", Seq=5, Level=3, Parents="ASSY0001", Material="LENS0001", Process=30, Qty=1, EventTime=now, EventUser="이승훈"),
        BillOfMaterial(Management="HP0001", Seq=6, Level=3, Parents="ASSY0001", Material="BAT0001", Process=50, Qty=1, EventTime=now, EventUser="이승훈"),
    ])

    plan1 = InputPlan(PlanDate=today, Management="HP0001", Status="투입진행", PlanQty=300, ResultQty=200, EventTime=now, EventUser="이승훈")
    plan2 = InputPlan(PlanDate=today, Management="AP0001", Status="계획수립", PlanQty=150, ResultQty=0, EventTime=now, EventUser="이승훈")
    db.add_all([plan1, plan2])
    db.flush()

    db.add_all([
        Lot(
            Lot="L26120001", Seq=3, Factory=1, Line=11, Management="HP0001", PlanID=plan1.PlanID,
            RoutingNo=103, LotStatus="진행", StartTime=now - timedelta(hours=2),
            PlanTime=now + timedelta(hours=1), EndTime=datetime(1900, 1, 1),
            InputQty=100, DefectQty=2, CurrentQty=98, PrevProcessTime=now - timedelta(minutes=25),
            EventTime=now - timedelta(minutes=25), EventUser="김정연",
        ),
        Lot(
            Lot="L26120002", Seq=1, Factory=1, Line=11, Management="HP0001", PlanID=plan1.PlanID,
            RoutingNo=101, LotStatus="생성", StartTime=now - timedelta(minutes=40),
            PlanTime=now + timedelta(hours=2), EndTime=datetime(1900, 1, 1),
            InputQty=100, DefectQty=0, CurrentQty=100, PrevProcessTime=now - timedelta(minutes=40),
            EventTime=now - timedelta(minutes=40), EventUser="이승훈",
        ),
    ])
    db.add_all([
        ProcessResult(
            Lot="L26120001", Seq=1, RoutingNo=101, Process=10, RepeatSeq=1, Work="완료",
            PlanTime=now - timedelta(hours=1, minutes=50), InputTime=now - timedelta(hours=2),
            FinishTime=now - timedelta(hours=1, minutes=40), InputQty=100, DefectQty=0, ResultQty=100,
            Machine="", StopTime=0, EventTime=now - timedelta(hours=1, minutes=40), EventUser="이승훈",
        ),
        ProcessResult(
            Lot="L26120001", Seq=2, RoutingNo=102, Process=20, RepeatSeq=1, Work="완료",
            PlanTime=now - timedelta(hours=1, minutes=30), InputTime=now - timedelta(hours=1, minutes=40),
            FinishTime=now - timedelta(minutes=25), InputQty=100, DefectQty=2, ResultQty=98,
            Machine="PI001", StopTime=0, EventTime=now - timedelta(minutes=25), EventUser="김정연",
        ),
    ])
    db.add_all([
        DefectResult(Lot="L26120001", Seq=2, Defect="D001", Qty=1, EventTime=now - timedelta(minutes=25), EventUser="김정연"),
        DefectResult(Lot="L26120001", Seq=2, Defect="D002", Qty=1, EventTime=now - timedelta(minutes=25), EventUser="김정연"),
    ])
    db.add(LastSerial(YearMonth=today.strftime("%Y%m"), SerialType="LOTID", MaxSerial=2, EventTime=now, EventUser="이승훈"))
    db.commit()

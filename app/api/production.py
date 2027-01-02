"""공정실적(ProcessResult), 검사실적(SpecResult), 설비(Machine) 관리 API."""
from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.mes_models import Factory, Line, Machine, MachineStop, Process, ProcessResult, Spec, SpecResult
from app.schemas.mes_schemas import (
    LotProcessRunRequest,
    MachineReleaseRequest,
    MachineStopRequest,
    SpecResultSaveRequest,
)
from app.services import mes_service

router = APIRouter(prefix="/api", tags=["Process & Machine"])


@router.post("/lots/run")
def run_lot_process(payload: LotProcessRunRequest, db: Session = Depends(get_db)):
    return mes_service.run_lot_process(db, payload)


@router.get("/spec-results")
def list_spec_results(
    lot: str = Query(...),
    seq: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    specs = {s.Spec: s.Name for s in db.query(Spec).all()}
    q = db.query(SpecResult).filter(SpecResult.Lot == lot)
    if seq is not None:
        q = q.filter(SpecResult.Seq == seq)
    rows = q.order_by(SpecResult.Seq.asc(), SpecResult.Spec.asc()).all()
    return [
        {
            "Lot": r.Lot,
            "Seq": r.Seq,
            "Spec": r.Spec,
            "SpecName": specs.get(r.Spec, str(r.Spec)),
            "Result": r.Result,
            "Judgment": r.Judgment,
            "EventTime": r.EventTime.isoformat() if r.EventTime else None,
            "EventUser": r.EventUser,
        }
        for r in rows
    ]


@router.post("/spec-results")
def save_spec_results(payload: SpecResultSaveRequest, db: Session = Depends(get_db)):
    return mes_service.save_spec_results(db, payload)


@router.get("/defect-rates")
def read_defect_rates(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    factory: Optional[int] = Query(None),
    line: Optional[int] = Query(None),
    process: Optional[int] = Query(None),
    management: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    return mes_service.get_defect_rates(
        db,
        start_date=start_date,
        end_date=end_date,
        factory=factory,
        line=line,
        process=process,
        management=management,
    )


@router.get("/process-results")
def list_process_results(
    lot: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=500),
    db: Session = Depends(get_db),
):
    procs = {p.Process: p.Name for p in db.query(Process).all()}
    q = db.query(ProcessResult)
    if lot:
        q = q.filter(ProcessResult.Lot == lot)
    rows = q.order_by(ProcessResult.FinishTime.desc()).limit(limit).all()
    return [
        {
            "Lot": r.Lot,
            "Seq": r.Seq,
            "RoutingNo": r.RoutingNo,
            "Process": r.Process,
            "ProcessName": procs.get(r.Process, str(r.Process)),
            "RepeatSeq": r.RepeatSeq,
            "Work": r.Work,
            "InputQty": r.InputQty,
            "DefectQty": r.DefectQty,
            "ResultQty": r.ResultQty,
            "Machine": r.Machine or "-",
            "FinishTime": r.FinishTime.isoformat() if r.FinishTime else None,
            "EventUser": r.EventUser,
        }
        for r in rows
    ]


@router.get("/machines")
def list_machines(
    factory: Optional[int] = Query(None),
    line: Optional[int] = Query(None),
    process: Optional[int] = Query(None),
    status: Optional[str] = Query(None),
    limit: int = Query(120, ge=1, le=10000),
    db: Session = Depends(get_db),
):
    factories = {f.Factory: f.Name for f in db.query(Factory).all()}
    lines = {ln.Line: ln.Name for ln in db.query(Line).all()}
    procs = {p.Process: p.Name for p in db.query(Process).all()}

    q = db.query(Machine)
    if factory is not None:
        q = q.filter(Machine.Factory == factory)
    if line is not None:
        q = q.filter(Machine.Line == line)
    if process is not None:
        q = q.filter(Machine.Process == process)
    if status:
        q = q.filter(Machine.Status == status)
    rows = q.order_by(Machine.Factory.asc(), Machine.Line.asc(), Machine.Machine.asc()).limit(limit).all()
    return [
        {
            "Machine": m.Machine,
            "Name": m.Name,
            "Factory": m.Factory,
            "FactoryName": factories.get(m.Factory, f"공장 {m.Factory}"),
            "Line": m.Line,
            "LineName": lines.get(m.Line, f"라인 {m.Line}"),
            "Process": m.Process,
            "ProcessName": procs.get(m.Process, str(m.Process)),
            "CycleType": m.CycleType,
            "Cycle": m.Cycle,
            "Status": m.Status,
            "StopID": m.StopID,
            "EventTime": m.EventTime.isoformat() if m.EventTime else None,
            "EventUser": m.EventUser,
        }
        for m in rows
    ]


@router.post("/machines/stop")
def stop_machine(payload: MachineStopRequest, db: Session = Depends(get_db)):
    return mes_service.stop_machine(db, payload)


@router.post("/machines/release")
def release_machine(payload: MachineReleaseRequest, db: Session = Depends(get_db)):
    return mes_service.release_machine(db, payload)


@router.get("/machine-stops")
def read_machine_stops(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    factory: Optional[int] = Query(None),
    line: Optional[int] = Query(None),
    process: Optional[int] = Query(None),
    machine: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    return mes_service.get_machine_stops(
        db,
        start_date=start_date,
        end_date=end_date,
        factory=factory,
        line=line,
        process=process,
        machine=machine,
    )


@router.get("/machines/{machine_code}/stops")
def list_machine_stops(machine_code: str, db: Session = Depends(get_db)):
    rows = (
        db.query(MachineStop)
        .filter(MachineStop.Machine == machine_code)
        .order_by(MachineStop.StopID.desc())
        .all()
    )
    return [
        {
            "StopID": s.StopID,
            "Machine": s.Machine,
            "StopCode": s.StopCode,
            "Status": s.Status,
            "StopReason": s.StopReason,
            "StopWorker": s.StopWorker,
            "StopTime": s.StopTime.isoformat() if s.StopTime else None,
            "ReleaseReason": s.ReleaseReason,
            "ReleaseWorker": s.ReleaseWorker,
        }
        for s in rows
    ]

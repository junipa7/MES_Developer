"""투입계획(InputPlan) 및 LOT 생성/조회/중지/해제 API."""
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.mes_models import LotStop
from app.schemas.mes_schemas import (
    InputPlanSaveRequest,
    LotCreateRequest,
    LotReleaseRequest,
    LotStopRequest,
)
from app.services import mes_service

router = APIRouter(prefix="/api", tags=["InputPlan & LOT"])


@router.get("/input-plans")
def list_input_plans(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    return mes_service.list_input_plans(db, start_date=start_date, end_date=end_date)


@router.post("/input-plans", status_code=201)
def save_input_plan(payload: InputPlanSaveRequest, db: Session = Depends(get_db)):
    return mes_service.save_input_plan(db, payload)


@router.post("/lots/create", status_code=201)
def create_lots(payload: LotCreateRequest, db: Session = Depends(get_db)):
    return mes_service.create_lots(db, payload)


@router.get("/lots")
def list_lots(
    status: Optional[str] = Query(None),
    plan_id: Optional[int] = Query(None),
    factory: Optional[int] = Query(None),
    line: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    return mes_service.list_lots(db, status=status, plan_id=plan_id, factory=factory, line=line)


@router.post("/lots/stop")
def stop_lot(payload: LotStopRequest, db: Session = Depends(get_db)):
    return mes_service.stop_lot(db, payload)


@router.post("/lots/release")
def release_lot(payload: LotReleaseRequest, db: Session = Depends(get_db)):
    return mes_service.release_lot(db, payload)


@router.get("/lots/{lot_id}/stops")
def list_lot_stops(lot_id: str, db: Session = Depends(get_db)):
    rows = (
        db.query(LotStop)
        .filter(LotStop.Lot == lot_id)
        .order_by(LotStop.StopID.desc())
        .all()
    )
    return [
        {
            "StopID": s.StopID,
            "Lot": s.Lot,
            "Seq": s.Seq,
            "Alarm": s.Alarm,
            "Status": s.Status,
            "StopReason": s.StopReason,
            "StopWorker": s.StopWorker,
            "StopTime": s.StopTime.isoformat() if s.StopTime else None,
            "ReleaseReason": s.ReleaseReason,
            "ReleaseWorker": s.ReleaseWorker,
        }
        for s in rows
    ]

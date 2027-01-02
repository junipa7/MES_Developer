"""시스템 기능(자동 생산 처리) API."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.mes_schemas import AutoProductionStartRequest
from app.services.auto_production import auto_production

router = APIRouter(prefix="/api/auto-production", tags=["Auto Production"])


@router.get("")
def read_auto_production(db: Session = Depends(get_db)):
    return auto_production.status(db)


@router.post("/start")
def start_auto_production(payload: AutoProductionStartRequest):
    auto_production.start(payload)
    return {
        "ok": True,
        "message": f"자동 생산 처리가 실행 중입니다. (시작~완료 {payload.MinMinutes:g}~{payload.MaxMinutes:g}분)",
    }


@router.post("/stop")
def stop_auto_production():
    auto_production.stop(wait=True)
    return {"ok": True, "message": "자동 생산 처리를 중지했습니다. (자동 고장 설비는 해제)"}

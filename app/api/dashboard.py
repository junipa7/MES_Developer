"""대시보드 집계 API."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.services import mes_service

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("")
def read_dashboard(db: Session = Depends(get_db)):
    return mes_service.get_dashboard_summary(db)

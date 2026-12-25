"""시스템 헬스 체크 및 DB 연결 진단 API."""
from fastapi import APIRouter
from app.core.config import settings
from app.core.database import check_db_connection

router = APIRouter(prefix="/api/health", tags=["System"])


@router.get("")
def health_check():
    db_status = check_db_connection()
    return {
        "app_name": settings.APP_NAME,
        "env": settings.APP_ENV,
        "status": "ok" if db_status["connected"] else "degraded",
        "database": db_status,
    }

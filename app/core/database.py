"""SQLAlchemy 데이터베이스 엔진 및 세션 관리 모듈 (MSSQL 우선 지원)."""
from collections.abc import Generator
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from app.core.config import settings

engine_kwargs: dict = {
    "pool_pre_ping": True,
    "future": True,
}

if settings.DB_TYPE == "sqlite":
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    # MSSQL 연결 풀 기본 설정
    engine_kwargs["pool_size"] = 10
    engine_kwargs["max_overflow"] = 20
    engine_kwargs["pool_recycle"] = 1800

engine = create_engine(settings.database_url, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)

Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """FastAPI Depends()용 DB 세션 제너레이터."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_db_connection() -> dict:
    """현재 DB 연결 상태를 점검하여 반환."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return {
            "connected": True,
            "db_type": settings.DB_TYPE,
            "target": settings.db_target_summary,
            "error": None,
        }
    except Exception as exc:
        return {
            "connected": False,
            "db_type": settings.DB_TYPE,
            "target": settings.db_target_summary,
            "error": str(exc),
        }

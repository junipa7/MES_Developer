"""MES FastAPI 메인 애플리케이션."""
from contextlib import asynccontextmanager
from pathlib import Path
import traceback
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api import dashboard, erd, health, master, production, system, work_orders
from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.services.auto_production import auto_production
from app.services.mes_service import seed_sqlite_demo_data

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = BASE_DIR / "static"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # SQLite 데모 모드에서는 자동으로 테이블 생성 및 샘플 데이터 적재
    # MSSQL 운영 모드에서는 database/schema_mssql.sql로 스키마를 관리하는 것을 권장
    if settings.DB_TYPE == "sqlite":
        Base.metadata.create_all(bind=engine)
        with SessionLocal() as db:
            seed_sqlite_demo_data(db)
    yield
    auto_production.stop(wait=True)


app = FastAPI(
    title=settings.APP_NAME,
    description="HTML5 + Python(FastAPI) + MSSQL 기반 MES 기본 프레임워크",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def disable_static_cache(request: Request, call_next):
    response = await call_next(request)
    if request.url.path == "/" or request.url.path.startswith("/static/"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
        response.headers["Pragma"] = "no-cache"
    return response


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    payload = {
        "detail": f"{type(exc).__name__}: {exc}",
        "error_type": type(exc).__name__,
        "path": str(request.url.path),
        "method": request.method,
    }
    if settings.APP_ENV == "development":
        payload["traceback"] = traceback.format_exc()
    return JSONResponse(status_code=500, content=payload)


# API 라우터 등록
app.include_router(health.router)
app.include_router(dashboard.router)
app.include_router(master.router)
app.include_router(work_orders.router)
app.include_router(production.router)
app.include_router(erd.router)
app.include_router(system.router)

# HTML5 정적 파일 서빙
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/", include_in_schema=False)
def serve_index():
    return FileResponse(str(STATIC_DIR / "index.html"))

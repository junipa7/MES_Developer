"""애플리케이션 환경설정 관리 모듈."""
import os
from urllib.parse import quote_plus
from dotenv import load_dotenv

load_dotenv()


class Settings:
    APP_NAME: str = os.getenv("APP_NAME", "MES Core Framework")
    APP_ENV: str = os.getenv("APP_ENV", "development")
    APP_HOST: str = os.getenv("APP_HOST", "0.0.0.0")
    APP_PORT: int = int(os.getenv("APP_PORT", "8000"))

    # DB_TYPE: "mssql" (운영/표준) 또는 "sqlite" (로컬 빠른 데모)
    DB_TYPE: str = os.getenv("DB_TYPE", "mssql").lower()

    MSSQL_SERVER: str = os.getenv("MSSQL_SERVER", "localhost")
    MSSQL_PORT: str = os.getenv("MSSQL_PORT", "1433")
    MSSQL_DATABASE: str = os.getenv("MSSQL_DATABASE", "MESDB")
    MSSQL_USER: str = os.getenv("MSSQL_USER", "sa")
    MSSQL_PASSWORD: str = os.getenv("MSSQL_PASSWORD", "")
    MSSQL_DRIVER: str = os.getenv("MSSQL_DRIVER", "ODBC Driver 17 for SQL Server")
    MSSQL_TRUST_CERT: str = os.getenv("MSSQL_TRUST_CERT", "yes")

    SQLITE_PATH: str = os.getenv("SQLITE_PATH", "./mes_dev.db")

    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "*").split(",")
        if origin.strip()
    ]

    @property
    def database_url(self) -> str:
        if self.DB_TYPE == "sqlite":
            return f"sqlite:///{self.SQLITE_PATH}"

        # MSSQL + pyodbc ODBC 연결 문자열
        odbc_str = (
            f"DRIVER={{{self.MSSQL_DRIVER}}};"
            f"SERVER={self.MSSQL_SERVER},{self.MSSQL_PORT};"
            f"DATABASE={self.MSSQL_DATABASE};"
            f"UID={self.MSSQL_USER};"
            f"PWD={self.MSSQL_PASSWORD};"
            f"TrustServerCertificate={self.MSSQL_TRUST_CERT};"
        )
        return f"mssql+pyodbc:///?odbc_connect={quote_plus(odbc_str)}"

    @property
    def db_target_summary(self) -> str:
        if self.DB_TYPE == "sqlite":
            return f"SQLite ({self.SQLITE_PATH})"
        return f"MSSQL ({self.MSSQL_SERVER}:{self.MSSQL_PORT}/{self.MSSQL_DATABASE})"


settings = Settings()

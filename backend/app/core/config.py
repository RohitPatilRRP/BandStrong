import os
from functools import lru_cache
from pathlib import Path
from typing import List

from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

_ROOT_DIR = Path(__file__).resolve().parent.parent.parent.parent
load_dotenv(_ROOT_DIR / ".env")
load_dotenv(_ROOT_DIR / ".env.local", override=True)

_IS_VERCEL = bool(os.getenv("VERCEL"))


def normalize_postgres_url(raw: str) -> str:
    if raw.startswith("postgres://"):
        return raw.replace("postgres://", "postgresql+psycopg://", 1)
    if raw.startswith("postgresql://") and "+psycopg" not in raw:
        return raw.replace("postgresql://", "postgresql+psycopg://", 1)
    return raw


def _resolve_database_url() -> str:
    raw = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL") or ""
    if not raw:
        return "sqlite:////tmp/bandstrong.db" if _IS_VERCEL else "sqlite:///./bandstrong.db"
    return normalize_postgres_url(raw)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "BANDSTRONG"
    ENVIRONMENT: str = "production" if _IS_VERCEL else "development"
    DEBUG: bool = not _IS_VERCEL

    DATABASE_URL: str = _resolve_database_url()

    JWT_SECRET_KEY: str = "bandstrong-dev-secret-key-change-in-production-min-32-chars"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 14

    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"]
    RATE_LIMIT_REQUESTS_PER_MINUTE: int = 120
    UPLOAD_DIR: str = "/tmp/uploads" if _IS_VERCEL else "./uploads"

    @property
    def upload_path(self) -> Path:
        path = Path(self.UPLOAD_DIR)
        path.mkdir(parents=True, exist_ok=True)
        return path


@lru_cache
def get_settings() -> Settings:
    return Settings()

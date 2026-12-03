import os
from functools import lru_cache
from typing import List
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "BunkOS VPD API"
    APP_VERSION: str = "1.0.0"
    APP_ENV: str = "development"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"

    # Supabase configuration
    SUPABASE_URL: str = "https://csngcqzgnsiifiqaimub.supabase.co"
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_JWT_SECRET: str = ""

    # PostgreSQL database URL
    DATABASE_URL: str = ""
    SUPABASE_DB_URL: str = ""

    # Auth / Token settings
    AUTH_USE_SUPABASE: bool = True
    LOCAL_JWT_SECRET: str = "bunkos-local-dev-jwt-secret-change-in-production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # CORS origins (comma-separated string or JSON list)
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    @field_validator("SUPABASE_DB_URL", "DATABASE_URL", mode="before")
    @classmethod
    def normalize_db_url(cls, v: str) -> str:
        if not v:
            return ""
        # Ensure SQLAlchemy uses psycopg v3 driver when postgres:// or postgresql:// is supplied
        if v.startswith("postgres://"):
            return v.replace("postgres://", "postgresql+psycopg://", 1)
        if v.startswith("postgresql://") and "+psycopg" not in v:
            return v.replace("postgresql://", "postgresql+psycopg://", 1)
        return v

    @property
    def effective_database_url(self) -> str:
        url = self.SUPABASE_DB_URL or self.DATABASE_URL
        if url:
            return url
        if self.APP_ENV in ("production", "staging"):
            raise RuntimeError(
                "SUPABASE_DB_URL or DATABASE_URL must be configured in production."
            )
        # Local development fallback SQLite database inside backend/
        default_sqlite = os.path.abspath(
            os.path.join(os.path.dirname(__file__), "..", "..", "bunkos_local.db")
        )
        return f"sqlite:///{default_sqlite}"

    @property
    def cors_origin_list(self) -> List[str]:
        origins = [o.strip().rstrip("/") for o in self.CORS_ORIGINS.split(",") if o.strip()]
        # Never return wildcard '*' for credentialed CORS
        return [o for o in origins if o != "*"] or ["http://localhost:3000"]

    @property
    def supabase_configured(self) -> bool:
        return bool(self.SUPABASE_URL and self.SUPABASE_ANON_KEY)


@lru_cache
def get_settings() -> Settings:
    return Settings()

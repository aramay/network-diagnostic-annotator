"""Typed runtime configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    """Application settings with validated local development defaults."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    app_host: str = "127.0.0.1"
    app_port: int = Field(default=8000, ge=1, le=65535)
    service_name: str = "network-diagnostic-annotator-api"
    service_version: str = "0.1.0"
    cors_origins: list[str] = Field(
        default_factory=lambda: [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    )
    fixtures_dir: Path = Field(default_factory=lambda: BACKEND_ROOT / "data" / "fixtures")
    annotations_file_path: Path = Field(
        default_factory=lambda: BACKEND_ROOT / "data" / "annotations.jsonl"
    )


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()

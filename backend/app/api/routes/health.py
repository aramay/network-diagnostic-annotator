"""Health-check endpoint routes."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Request

from app.config import Settings
from app.schemas.health import HealthResponse

router = APIRouter(tags=["health"])


def get_app_settings(request: Request) -> Settings:
    """Resolve settings attached to the running FastAPI application."""
    return request.app.state.settings


@router.get("/health", response_model=HealthResponse, summary="Service health check")
async def get_health(
    settings: Annotated[Settings, Depends(get_app_settings)],
) -> HealthResponse:
    """Return current service status, identity metadata, and UTC timestamp."""
    return HealthResponse(
        status="ok",
        service=settings.service_name,
        version=settings.service_version,
        timestamp=datetime.now(UTC),
    )

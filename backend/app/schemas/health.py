"""Response schema for the service health-check endpoint."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Pydantic-validated payload returned by GET /api/v1/health."""

    status: Literal["ok"] = Field(description="Current health status of the API service.")
    service: str = Field(description="Identifier of the responding backend service.")
    version: str = Field(description="Semantic version of the backend service.")
    timestamp: datetime = Field(description="Current UTC timestamp in ISO-8601 format.")

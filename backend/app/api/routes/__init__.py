"""Versioned REST route registration."""

from fastapi import APIRouter

from app.api.routes.health import router as health_router
from app.api.routes.tickets import router as tickets_router

api_v1_router = APIRouter()
api_v1_router.include_router(health_router)
api_v1_router.include_router(tickets_router)

__all__ = ["api_v1_router", "health_router", "tickets_router"]

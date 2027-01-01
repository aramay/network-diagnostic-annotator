"""FastAPI application factory and ASGI entry point."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.adapters.local_json import (
    JsonlAnnotationAdapter,
    LocalJsonConfigAdapter,
    LocalJsonRoutingAdapter,
    LocalJsonTelemetryAdapter,
    LocalJsonTicketAdapter,
)
from app.api import api_v1_router
from app.config import Settings, get_settings
from app.services.diagnostic import DiagnosticService


def create_app(settings: Settings | None = None) -> FastAPI:
    """Construct and configure the FastAPI application instance."""
    resolved_settings = settings if settings is not None else get_settings()

    application = FastAPI(
        title="Network Diagnostic Annotator API",
        version=resolved_settings.service_version,
    )
    application.state.settings = resolved_settings
    application.state.diagnostic_service = DiagnosticService(
        tickets=LocalJsonTicketAdapter(resolved_settings.fixtures_dir),
        configs=LocalJsonConfigAdapter(resolved_settings.fixtures_dir),
        telemetry=LocalJsonTelemetryAdapter(resolved_settings.fixtures_dir),
        routing=LocalJsonRoutingAdapter(resolved_settings.fixtures_dir),
        annotations=JsonlAnnotationAdapter(resolved_settings.annotations_file_path),
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(api_v1_router, prefix="/api/v1")

    return application


app = create_app()

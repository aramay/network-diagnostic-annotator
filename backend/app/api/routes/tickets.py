"""REST endpoints for tickets, correlated diagnostic context, and annotations."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.schemas.diagnostic import (
    AnnotationStatus,
    DiagnosticAnnotation,
    DiagnosticAnnotationCreate,
    DiagnosticContext,
    TicketSummary,
)
from app.services.diagnostic import DiagnosticService, TicketNotFoundError

router = APIRouter(prefix="/tickets", tags=["tickets"])


def get_diagnostic_service(request: Request) -> DiagnosticService:
    """Resolve the DiagnosticService attached to the running FastAPI application."""
    return request.app.state.diagnostic_service


@router.get("", response_model=list[TicketSummary], summary="List support tickets")
async def list_tickets(
    service: Annotated[DiagnosticService, Depends(get_diagnostic_service)],
    annotation_status: Annotated[
        AnnotationStatus | None,
        Query(alias="status", description="Optional filter by annotation status."),
    ] = None,
) -> list[TicketSummary]:
    """Return all support tickets ordered by creation timestamp descending."""
    return service.list_tickets(status=annotation_status)


@router.get(
    "/{ticket_id}/context",
    response_model=DiagnosticContext,
    summary="Get correlated diagnostic context for a ticket",
)
async def get_ticket_context(
    ticket_id: str,
    service: Annotated[DiagnosticService, Depends(get_diagnostic_service)],
) -> DiagnosticContext:
    """Return full cross-layer diagnostic context for the specified ticket."""
    try:
        return service.get_diagnostic_context(ticket_id)
    except TicketNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc


@router.post(
    "/{ticket_id}/annotations",
    response_model=DiagnosticAnnotation,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a new diagnostic annotation for a ticket",
)
async def create_ticket_annotation(
    ticket_id: str,
    payload: DiagnosticAnnotationCreate,
    service: Annotated[DiagnosticService, Depends(get_diagnostic_service)],
) -> DiagnosticAnnotation:
    """Validate and append a new diagnostic annotation revision for a ticket."""
    try:
        return service.create_annotation(ticket_id, payload)
    except TicketNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc

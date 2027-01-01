"""Typing Protocol definitions for external data source and persistence adapters."""

from typing import Protocol

from app.schemas.diagnostic import (
    DeviceConfigSnapshot,
    DiagnosticAnnotation,
    RoutingContext,
    SupportTicket,
    TelemetrySeries,
)


class TicketAdapter(Protocol):
    """Port for retrieving historical support tickets."""

    def list_tickets(self) -> list[SupportTicket]:
        """Return all available support tickets."""
        ...

    def get_ticket(self, ticket_id: str) -> SupportTicket | None:
        """Return a single support ticket by ID, or None if not found."""
        ...


class ConfigAdapter(Protocol):
    """Port for retrieving point-in-time device configuration snapshots."""

    def get_config_for_ticket(self, ticket_id: str) -> DeviceConfigSnapshot | None:
        """Return the point-in-time device config snapshot for a ticket."""
        ...


class TelemetryAdapter(Protocol):
    """Port for retrieving data-plane telemetry series."""

    def get_telemetry_for_ticket(self, ticket_id: str) -> TelemetrySeries | None:
        """Return the data-plane telemetry series for a ticket."""
        ...


class RoutingAdapter(Protocol):
    """Port for retrieving external routing snapshots and BGP update events."""

    def get_routing_for_ticket(self, ticket_id: str) -> RoutingContext | None:
        """Return external routing context for a ticket."""
        ...


class AnnotationAdapter(Protocol):
    """Port for reading and persisting append-only diagnostic annotations."""

    def list_annotations(self, ticket_id: str | None = None) -> list[DiagnosticAnnotation]:
        """Return persisted annotations, optionally filtered to a single ticket."""
        ...

    def append_annotation(self, annotation: DiagnosticAnnotation) -> DiagnosticAnnotation:
        """Persist a new diagnostic annotation record in append-only fashion."""
        ...

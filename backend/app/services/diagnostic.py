"""Diagnostic aggregation service orchestrating all five domain adapters."""

from collections import Counter
from datetime import UTC, datetime
from uuid import uuid4

from app.adapters.protocols import (
    AnnotationAdapter,
    ConfigAdapter,
    RoutingAdapter,
    TelemetryAdapter,
    TicketAdapter,
)
from app.schemas.diagnostic import (
    AnnotationStatus,
    DiagnosticAnnotation,
    DiagnosticAnnotationCreate,
    DiagnosticContext,
    TicketSummary,
)


class TicketNotFoundError(LookupError):
    """Raised when a requested ticket_id does not exist."""

    def __init__(self, ticket_id: str) -> None:
        super().__init__(f"Ticket '{ticket_id}' not found.")
        self.ticket_id = ticket_id


class DiagnosticDataMissingError(RuntimeError):
    """Raised when correlated diagnostic data for an existing ticket is missing."""

    def __init__(self, ticket_id: str, layer: str) -> None:
        super().__init__(f"Missing {layer} data for ticket '{ticket_id}'.")
        self.ticket_id = ticket_id
        self.layer = layer


class DiagnosticService:
    """Composes ticket, config, telemetry, routing, and annotation adapters."""

    def __init__(
        self,
        tickets: TicketAdapter,
        configs: ConfigAdapter,
        telemetry: TelemetryAdapter,
        routing: RoutingAdapter,
        annotations: AnnotationAdapter,
    ) -> None:
        self._tickets = tickets
        self._configs = configs
        self._telemetry = telemetry
        self._routing = routing
        self._annotations = annotations

    def list_tickets(self, status: AnnotationStatus | None = None) -> list[TicketSummary]:
        """Return tickets ordered by created_at descending with derived annotation status."""
        tickets = self._tickets.list_tickets()
        annotation_counts = Counter(
            annotation.ticket_id for annotation in self._annotations.list_annotations()
        )

        summaries: list[TicketSummary] = []
        for ticket in tickets:
            count = annotation_counts.get(ticket.ticket_id, 0)
            derived_status: AnnotationStatus = "annotated" if count > 0 else "unreviewed"
            if status is not None and derived_status != status:
                continue
            summaries.append(
                TicketSummary(
                    ticket_id=ticket.ticket_id,
                    title=ticket.title,
                    severity=ticket.severity,
                    created_at=ticket.created_at,
                    site=ticket.site,
                    device_id=ticket.device_id,
                    affected_prefix=ticket.affected_prefix,
                    annotation_status=derived_status,
                    annotation_count=count,
                )
            )

        summaries.sort(key=lambda item: item.created_at, reverse=True)
        return summaries

    def get_diagnostic_context(self, ticket_id: str) -> DiagnosticContext:
        """Assemble the full correlated cross-layer diagnostic context for a ticket."""
        ticket = self._tickets.get_ticket(ticket_id)
        if ticket is None:
            raise TicketNotFoundError(ticket_id)

        device_config = self._configs.get_config_for_ticket(ticket_id)
        if device_config is None:
            raise DiagnosticDataMissingError(ticket_id, "device_config")

        telemetry = self._telemetry.get_telemetry_for_ticket(ticket_id)
        if telemetry is None:
            raise DiagnosticDataMissingError(ticket_id, "telemetry")

        routing = self._routing.get_routing_for_ticket(ticket_id)
        if routing is None:
            raise DiagnosticDataMissingError(ticket_id, "routing")

        annotations = self._annotations.list_annotations(ticket_id=ticket_id)
        annotation_status: AnnotationStatus = "annotated" if annotations else "unreviewed"

        return DiagnosticContext(
            ticket=ticket,
            device_config=device_config,
            telemetry=telemetry,
            routing=routing,
            annotations=annotations,
            annotation_status=annotation_status,
        )

    def create_annotation(
        self,
        ticket_id: str,
        payload: DiagnosticAnnotationCreate,
    ) -> DiagnosticAnnotation:
        """Validate ticket existence, assign metadata, and persist a new annotation revision."""
        ticket = self._tickets.get_ticket(ticket_id)
        if ticket is None:
            raise TicketNotFoundError(ticket_id)

        existing = self._annotations.list_annotations(ticket_id=ticket_id)
        next_revision = max((item.revision for item in existing), default=0) + 1

        record = DiagnosticAnnotation(
            annotation_id=f"ann-{uuid4().hex[:12]}",
            ticket_id=ticket_id,
            revision=next_revision,
            root_cause_category=payload.root_cause_category,
            evidence_references=payload.evidence_references,
            ruled_out_hypotheses=payload.ruled_out_hypotheses,
            reasoning=payload.reasoning,
            author=payload.author,
            created_at=datetime.now(UTC),
        )
        return self._annotations.append_annotation(record)

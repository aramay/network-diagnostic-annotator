"""Core Pydantic domain and API schemas for the diagnostic annotation workflow."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

AnnotationStatus = Literal["unreviewed", "annotated"]
TicketSeverity = Literal["low", "medium", "high", "critical"]
RpkiStatus = Literal["valid", "invalid", "not_found", "unknown"]
BgpEventType = Literal["announce", "withdraw"]
EvidenceSource = Literal["ticket", "config", "telemetry", "routing"]
RootCauseCategory = Literal[
    "rpki_invalid_or_hijack",
    "bgp_path_or_peering_anomaly",
    "interface_degradation",
    "config_misconfiguration",
    "hardware_fault",
    "other",
]


class SupportTicket(BaseModel):
    """Historical network support ticket describing a reported incident."""

    ticket_id: str
    title: str
    summary: str
    symptoms: list[str]
    severity: TicketSeverity
    created_at: datetime
    incident_window_start: datetime
    incident_window_end: datetime
    site: str
    device_id: str
    affected_prefix: str


class TicketSummary(BaseModel):
    """Lightweight queue item summarizing a ticket and its annotation state."""

    ticket_id: str
    title: str
    severity: TicketSeverity
    created_at: datetime
    site: str
    device_id: str
    affected_prefix: str
    annotation_status: AnnotationStatus
    annotation_count: int = Field(ge=0)


class DeviceConfigSnapshot(BaseModel):
    """Point-in-time device configuration state captured for an incident."""

    device_id: str
    hostname: str
    role: str
    captured_at: datetime
    last_change_summary: str
    last_changed_at: datetime
    config_snippet: str


class TelemetryPoint(BaseModel):
    """Single timestamped data-plane telemetry sample."""

    timestamp: datetime
    latency_ms: float = Field(ge=0)
    packet_loss_pct: float = Field(ge=0, le=100)
    interface_errors: int = Field(ge=0)


class TelemetrySeries(BaseModel):
    """Time-series telemetry measurements for a device interface."""

    device_id: str
    interface_name: str
    points: list[TelemetryPoint]


class RoutingSnapshot(BaseModel):
    """Point-in-time external BGP/RPKI routing state normalized from RouteViews."""

    prefix: str
    origin_asn: int = Field(ge=0)
    rpki_status: RpkiStatus
    rpki_detail: str
    peer_count: int = Field(ge=0)
    observed_as_paths: list[str]
    collector: str
    captured_at: datetime


class BgpUpdateEvent(BaseModel):
    """Forward-compatible BGP update event model reserved for MRT archive ingestion."""

    timestamp: datetime
    event_type: BgpEventType
    prefix: str
    peer_asn: int = Field(ge=0)
    as_path: list[int]
    collector: str


class RoutingContext(BaseModel):
    """External routing evidence combining a snapshot and update timeline."""

    snapshot: RoutingSnapshot
    update_events: list[BgpUpdateEvent] = Field(default_factory=list)


class EvidenceReference(BaseModel):
    """Structured citation pointing to a specific diagnostic layer and observation."""

    model_config = ConfigDict(str_strip_whitespace=True)

    source: EvidenceSource
    detail: str = Field(min_length=1)


class DiagnosticAnnotationCreate(BaseModel):
    """Request payload for submitting a new append-only diagnostic annotation."""

    model_config = ConfigDict(str_strip_whitespace=True)

    root_cause_category: RootCauseCategory
    evidence_references: list[EvidenceReference] = Field(default_factory=list)
    ruled_out_hypotheses: list[str] = Field(default_factory=list)
    reasoning: str = Field(min_length=1)
    author: str = Field(default="network-engineer", min_length=1)

    @field_validator("ruled_out_hypotheses")
    @classmethod
    def validate_ruled_out_hypotheses(cls, items: list[str]) -> list[str]:
        """Trim and reject empty hypothesis entries."""
        cleaned: list[str] = []
        for item in items:
            trimmed = item.strip()
            if not trimmed:
                raise ValueError("Ruled-out hypothesis entries must be non-empty.")
            cleaned.append(trimmed)
        return cleaned


class DiagnosticAnnotation(BaseModel):
    """Persisted, append-only diagnostic annotation record."""

    annotation_id: str
    ticket_id: str
    revision: int = Field(ge=1)
    root_cause_category: RootCauseCategory
    evidence_references: list[EvidenceReference] = Field(default_factory=list)
    ruled_out_hypotheses: list[str] = Field(default_factory=list)
    reasoning: str
    author: str
    created_at: datetime


class DiagnosticContext(BaseModel):
    """Correlated cross-layer diagnostic context for a single support ticket."""

    ticket: SupportTicket
    device_config: DeviceConfigSnapshot
    telemetry: TelemetrySeries
    routing: RoutingContext
    annotations: list[DiagnosticAnnotation]
    annotation_status: AnnotationStatus

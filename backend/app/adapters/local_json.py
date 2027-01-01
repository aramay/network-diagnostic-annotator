"""Local JSON fixture adapters and append-only JSONL annotation persistence."""

import json
import threading
from pathlib import Path

from pydantic import TypeAdapter

from app.schemas.diagnostic import (
    DeviceConfigSnapshot,
    DiagnosticAnnotation,
    RoutingContext,
    RoutingSnapshot,
    SupportTicket,
    TelemetrySeries,
)

_TICKET_LIST_ADAPTER = TypeAdapter(list[SupportTicket])
_CONFIG_MAP_ADAPTER = TypeAdapter(dict[str, DeviceConfigSnapshot])
_TELEMETRY_MAP_ADAPTER = TypeAdapter(dict[str, TelemetrySeries])
_ROUTING_MAP_ADAPTER = TypeAdapter(dict[str, RoutingSnapshot])


def _load_json(path: Path) -> object:
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


class LocalJsonTicketAdapter:
    """Read-only TicketAdapter backed by a local JSON fixture file."""

    def __init__(self, fixtures_dir: Path, filename: str = "tickets.json") -> None:
        self._file_path = fixtures_dir / filename

    def _load_tickets(self) -> list[SupportTicket]:
        raw = _load_json(self._file_path)
        return _TICKET_LIST_ADAPTER.validate_python(raw)

    def list_tickets(self) -> list[SupportTicket]:
        """Return all tickets from the local JSON fixture."""
        return self._load_tickets()

    def get_ticket(self, ticket_id: str) -> SupportTicket | None:
        """Return a ticket matching ticket_id, or None if absent."""
        for ticket in self._load_tickets():
            if ticket.ticket_id == ticket_id:
                return ticket
        return None


class LocalJsonConfigAdapter:
    """Read-only ConfigAdapter backed by a local JSON fixture mapping."""

    def __init__(self, fixtures_dir: Path, filename: str = "configs.json") -> None:
        self._file_path = fixtures_dir / filename

    def get_config_for_ticket(self, ticket_id: str) -> DeviceConfigSnapshot | None:
        """Return the point-in-time device config snapshot for ticket_id."""
        raw = _load_json(self._file_path)
        configs = _CONFIG_MAP_ADAPTER.validate_python(raw)
        return configs.get(ticket_id)


class LocalJsonTelemetryAdapter:
    """Read-only TelemetryAdapter backed by a local JSON fixture mapping."""

    def __init__(self, fixtures_dir: Path, filename: str = "telemetry.json") -> None:
        self._file_path = fixtures_dir / filename

    def get_telemetry_for_ticket(self, ticket_id: str) -> TelemetrySeries | None:
        """Return the data-plane telemetry series for ticket_id."""
        raw = _load_json(self._file_path)
        telemetry_map = _TELEMETRY_MAP_ADAPTER.validate_python(raw)
        return telemetry_map.get(ticket_id)


class LocalJsonRoutingAdapter:
    """Read-only RoutingAdapter backed by local RouteViews-shaped JSON snapshots."""

    def __init__(self, fixtures_dir: Path, filename: str = "routing_snapshots.json") -> None:
        self._file_path = fixtures_dir / filename

    def get_routing_for_ticket(self, ticket_id: str) -> RoutingContext | None:
        """Return RoutingContext with snapshot populated and empty update_events."""
        raw = _load_json(self._file_path)
        snapshots = _ROUTING_MAP_ADAPTER.validate_python(raw)
        snapshot = snapshots.get(ticket_id)
        if snapshot is None:
            return None
        return RoutingContext(snapshot=snapshot, update_events=[])


class JsonlAnnotationAdapter:
    """Append-only AnnotationAdapter backed by a local JSONL file."""

    def __init__(self, file_path: Path) -> None:
        self._file_path = file_path
        self._lock = threading.Lock()

    def list_annotations(self, ticket_id: str | None = None) -> list[DiagnosticAnnotation]:
        """Read persisted annotations from JSONL, safely handling missing or empty files."""
        with self._lock:
            if not self._file_path.exists():
                return []

            annotations: list[DiagnosticAnnotation] = []
            with self._file_path.open("r", encoding="utf-8") as handle:
                for raw_line in handle:
                    line = raw_line.strip()
                    if not line:
                        continue
                    record = DiagnosticAnnotation.model_validate_json(line)
                    if ticket_id is None or record.ticket_id == ticket_id:
                        annotations.append(record)

        annotations.sort(key=lambda item: (item.revision, item.created_at))
        return annotations

    def append_annotation(self, annotation: DiagnosticAnnotation) -> DiagnosticAnnotation:
        """Append a single serialized annotation line to the JSONL file."""
        serialized = annotation.model_dump_json()
        with self._lock:
            self._file_path.parent.mkdir(parents=True, exist_ok=True)
            with self._file_path.open("a", encoding="utf-8") as handle:
                handle.write(f"{serialized}\n")
                handle.flush()
        return annotation

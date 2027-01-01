"""HTTP-seam tests for tickets, correlated diagnostic context, and JSONL annotations."""

from datetime import datetime, timedelta
from pathlib import Path

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def _make_client(tmp_path: Path) -> tuple[TestClient, Settings]:
    settings = Settings(annotations_file_path=tmp_path / "annotations.jsonl")
    return TestClient(create_app(settings)), settings


def test_list_tickets_returns_all_seeded_incidents_ordered_desc(tmp_path: Path) -> None:
    """GET /api/v1/tickets returns all 4 seeded incidents as unreviewed, newest first."""
    client, _ = _make_client(tmp_path)

    response = client.get("/api/v1/tickets")
    assert response.status_code == 200

    tickets = response.json()
    assert len(tickets) == 4
    assert [t["ticket_id"] for t in tickets] == [
        "INC-2026-001",
        "INC-2026-002",
        "INC-2026-003",
        "INC-2026-004",
    ]
    assert all(t["annotation_status"] == "unreviewed" for t in tickets)
    assert all(t["annotation_count"] == 0 for t in tickets)

    timestamps = [datetime.fromisoformat(t["created_at"]) for t in tickets]
    assert timestamps == sorted(timestamps, reverse=True)

    unreviewed = client.get("/api/v1/tickets", params={"status": "unreviewed"})
    assert unreviewed.status_code == 200
    assert len(unreviewed.json()) == 4

    annotated = client.get("/api/v1/tickets", params={"status": "annotated"})
    assert annotated.status_code == 200
    assert annotated.json() == []


def test_get_ticket_context_returns_correlated_layers_and_empty_update_events(
    tmp_path: Path,
) -> None:
    """GET /api/v1/tickets/{id}/context returns all layers with empty routing.update_events."""
    client, _ = _make_client(tmp_path)

    response = client.get("/api/v1/tickets/INC-2026-001/context")
    assert response.status_code == 200

    context = response.json()
    assert context["ticket"]["ticket_id"] == "INC-2026-001"
    assert context["ticket"]["affected_prefix"] == "203.0.113.0/24"
    assert context["device_config"]["device_id"] == "edge-rtr-iad01"
    assert context["telemetry"]["device_id"] == "edge-rtr-iad01"
    assert len(context["telemetry"]["points"]) == 12
    assert context["routing"]["snapshot"]["prefix"] == "203.0.113.0/24"
    assert context["routing"]["snapshot"]["rpki_status"] == "invalid"
    assert context["routing"]["update_events"] == []
    assert context["annotations"] == []
    assert context["annotation_status"] == "unreviewed"


def test_get_ticket_context_returns_404_for_unknown_ticket(tmp_path: Path) -> None:
    """GET /api/v1/tickets/{id}/context returns 404 when ticket_id does not exist."""
    client, _ = _make_client(tmp_path)

    response = client.get("/api/v1/tickets/INC-UNKNOWN-999/context")
    assert response.status_code == 404
    assert "detail" in response.json()


def test_create_annotation_validates_payload_and_unknown_ticket(tmp_path: Path) -> None:
    """POST /api/v1/tickets/{id}/annotations returns 422 on invalid input and 404 on unknown ID."""
    client, _ = _make_client(tmp_path)

    empty_reasoning = client.post(
        "/api/v1/tickets/INC-2026-001/annotations",
        json={
            "root_cause_category": "rpki_invalid_or_hijack",
            "reasoning": "   ",
        },
    )
    assert empty_reasoning.status_code == 422

    invalid_category = client.post(
        "/api/v1/tickets/INC-2026-001/annotations",
        json={
            "root_cause_category": "solar_flare",
            "reasoning": "Unexpected category value.",
        },
    )
    assert invalid_category.status_code == 422

    empty_hypothesis = client.post(
        "/api/v1/tickets/INC-2026-001/annotations",
        json={
            "root_cause_category": "rpki_invalid_or_hijack",
            "ruled_out_hypotheses": ["  "],
            "reasoning": "Valid reasoning text.",
        },
    )
    assert empty_hypothesis.status_code == 422

    unknown_ticket = client.post(
        "/api/v1/tickets/INC-UNKNOWN-999/annotations",
        json={
            "root_cause_category": "rpki_invalid_or_hijack",
            "reasoning": "Valid reasoning for nonexistent ticket.",
        },
    )
    assert unknown_ticket.status_code == 404
    assert "detail" in unknown_ticket.json()


def test_annotations_append_revisions_update_queue_and_survive_restart(tmp_path: Path) -> None:
    """Annotations persist to JSONL, increment revisions, update status, and reload on restart."""
    client, settings = _make_client(tmp_path)

    first_response = client.post(
        "/api/v1/tickets/INC-2026-001/annotations",
        json={
            "root_cause_category": "rpki_invalid_or_hijack",
            "evidence_references": [
                {
                    "source": "routing",
                    "detail": "RPKI invalid: observed AS64510 instead of AS64500",
                },
                {
                    "source": "telemetry",
                    "detail": "Packet loss spiked to 34.2% with 0 interface errors",
                },
            ],
            "ruled_out_hypotheses": ["Local edge hardware fault (0 CRC/interface errors)"],
            "reasoning": (
                "Unauthorized origin AS64510 announced 203.0.113.0/24 "
                "causing RPKI invalid drops."
            ),
        },
    )
    assert first_response.status_code == 201
    first_record = first_response.json()
    assert first_record["ticket_id"] == "INC-2026-001"
    assert first_record["revision"] == 1
    assert first_record["author"] == "network-engineer"
    assert first_record["annotation_id"].startswith("ann-")
    created_at = datetime.fromisoformat(first_record["created_at"])
    assert created_at.tzinfo is not None
    assert created_at.utcoffset() == timedelta(0)

    second_response = client.post(
        "/api/v1/tickets/INC-2026-001/annotations",
        json={
            "root_cause_category": "rpki_invalid_or_hijack",
            "evidence_references": [
                {"source": "config", "detail": "No local config changes since 2026-02-06"},
            ],
            "ruled_out_hypotheses": ["Recent router configuration regression"],
            "reasoning": "Confirmed hijack mitigated after upstream transit filtered AS64510.",
            "author": "senior-netops",
        },
    )
    assert second_response.status_code == 201
    second_record = second_response.json()
    assert second_record["revision"] == 2
    assert second_record["author"] == "senior-netops"

    assert settings.annotations_file_path.exists()

    # Simulate a full backend restart with a fresh FastAPI application instance.
    restarted_client = TestClient(create_app(settings))

    annotated_list = restarted_client.get("/api/v1/tickets", params={"status": "annotated"})
    assert annotated_list.status_code == 200
    annotated_tickets = annotated_list.json()
    assert len(annotated_tickets) == 1
    assert annotated_tickets[0]["ticket_id"] == "INC-2026-001"
    assert annotated_tickets[0]["annotation_status"] == "annotated"
    assert annotated_tickets[0]["annotation_count"] == 2

    unreviewed_list = restarted_client.get("/api/v1/tickets", params={"status": "unreviewed"})
    assert unreviewed_list.status_code == 200
    assert len(unreviewed_list.json()) == 3

    reloaded_context = restarted_client.get("/api/v1/tickets/INC-2026-001/context")
    assert reloaded_context.status_code == 200
    payload = reloaded_context.json()
    assert payload["annotation_status"] == "annotated"
    assert [item["revision"] for item in payload["annotations"]] == [1, 2]
    assert payload["annotations"][0]["annotation_id"] == first_record["annotation_id"]
    assert payload["annotations"][1]["annotation_id"] == second_record["annotation_id"]

"""Offline httpx.MockTransport tests for the RouteViews snapshot capture script."""

from datetime import UTC, datetime

import httpx
import pytest

from scripts.fetch_routeviews import fetch_routing_snapshot


def test_fetch_routing_snapshot_normalizes_routeviews_endpoints() -> None:
    """fetch_routing_snapshot queries /prefix/, /rpki, and /rib/peers and normalizes output."""
    requested_paths: list[tuple[str, str]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        requested_paths.append((request.url.path, request.url.params.get("prefix", "")))
        if request.url.path == "/prefix/":
            return httpx.Response(
                200,
                json={
                    "prefix": "203.0.113.0/24",
                    "origin_asn": 64510,
                    "collector": "route-views2",
                    "captured_at": "2026-02-18T14:25:00Z",
                    "routes": [
                        {"as_path": [64496, 64505, 64510]},
                        {"as_path": "64498 64506 64510"},
                    ],
                },
            )
        if request.url.path == "/rpki":
            return httpx.Response(
                200,
                json={
                    "prefix": "203.0.113.0/24",
                    "status": "invalid_asn",
                    "detail": "ROA mismatch: expected AS64500, observed AS64510.",
                },
            )
        if request.url.path == "/rib/peers":
            return httpx.Response(
                200,
                json={
                    "collector": "route-views2",
                    "peer_count": 14,
                    "peers": [
                        {"peer_asn": 64496, "as_path": "64496 64505 64510"},
                        {"peer_asn": 64499, "as_path": [64499, 64505, 64510]},
                    ],
                },
            )
        return httpx.Response(404, json={"detail": "not found"})

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as client:
        snapshot = fetch_routing_snapshot(
            prefix="203.0.113.0/24",
            client=client,
            base_url="https://api.routeviews.org",
        )

    assert requested_paths == [
        ("/prefix/", "203.0.113.0/24"),
        ("/rpki", "203.0.113.0/24"),
        ("/rib/peers", "203.0.113.0/24"),
    ]
    assert snapshot.prefix == "203.0.113.0/24"
    assert snapshot.origin_asn == 64510
    assert snapshot.rpki_status == "invalid"
    assert snapshot.rpki_detail == "ROA mismatch: expected AS64500, observed AS64510."
    assert snapshot.peer_count == 14
    assert snapshot.observed_as_paths == [
        "64496 64505 64510",
        "64498 64506 64510",
        "64499 64505 64510",
    ]
    assert snapshot.collector == "route-views2"
    assert snapshot.captured_at == datetime(2026, 2, 18, 14, 25, 0, tzinfo=UTC)


def test_fetch_routing_snapshot_raises_when_origin_asn_unavailable() -> None:
    """fetch_routing_snapshot raises ValueError if no origin ASN can be extracted."""

    def handler(request: httpx.Request) -> httpx.Response:
        if request.url.path == "/prefix/":
            return httpx.Response(200, json={"prefix": "192.0.2.0/24"})
        if request.url.path == "/rpki":
            return httpx.Response(200, json={"status": "not-found"})
        if request.url.path == "/rib/peers":
            return httpx.Response(200, json={"peers": []})
        return httpx.Response(404)

    transport = httpx.MockTransport(handler)
    with httpx.Client(transport=transport) as client:
        with pytest.raises(ValueError, match="origin_asn"):
            fetch_routing_snapshot(prefix="192.0.2.0/24", client=client)

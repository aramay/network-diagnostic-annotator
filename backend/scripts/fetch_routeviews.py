"""Standalone CLI and helper to capture point-in-time RouteViews routing snapshots."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

import httpx

from app.schemas.diagnostic import RoutingSnapshot, RpkiStatus

DEFAULT_ROUTEVIEWS_BASE_URL = "https://api.routeviews.org"


def _normalize_rpki_status(raw_status: Any) -> RpkiStatus:
    if not isinstance(raw_status, str):
        return "unknown"
    normalized = raw_status.strip().lower().replace("-", "_").replace(" ", "_")
    if normalized == "valid":
        return "valid"
    if normalized.startswith("invalid"):
        return "invalid"
    if normalized in {"not_found", "notfound"}:
        return "not_found"
    return "unknown"


def _normalize_as_path(raw_path: Any) -> str | None:
    if isinstance(raw_path, str):
        cleaned = " ".join(raw_path.split())
        return cleaned or None
    if isinstance(raw_path, list) and raw_path:
        return " ".join(str(hop).strip() for hop in raw_path if str(hop).strip())
    return None


def _extract_as_paths(prefix_payload: dict[str, Any], peers_payload: dict[str, Any]) -> list[str]:
    paths: list[str] = []
    seen: set[str] = set()

    def _add(raw_path: Any) -> None:
        formatted = _normalize_as_path(raw_path)
        if formatted and formatted not in seen:
            seen.add(formatted)
            paths.append(formatted)

    for source in (prefix_payload, peers_payload):
        for key in ("observed_as_paths", "as_paths"):
            items = source.get(key)
            if isinstance(items, list):
                for item in items:
                    _add(item)
        for list_key in ("routes", "peers"):
            entries = source.get(list_key)
            if isinstance(entries, list):
                for entry in entries:
                    if isinstance(entry, dict) and "as_path" in entry:
                        _add(entry["as_path"])

    return paths


def _extract_origin_asn(
    prefix_payload: dict[str, Any],
    rpki_payload: dict[str, Any],
    as_paths: list[str],
) -> int:
    for source in (prefix_payload, rpki_payload):
        for key in ("origin_asn", "asn"):
            value = source.get(key)
            if isinstance(value, int) and value >= 0:
                return value
            if isinstance(value, str) and value.strip().isdigit():
                return int(value.strip())
        origins = source.get("origins")
        if isinstance(origins, list) and origins:
            first = origins[0]
            if isinstance(first, int) and first >= 0:
                return first
            if isinstance(first, str) and first.strip().isdigit():
                return int(first.strip())

    for path in as_paths:
        tokens = path.split()
        if tokens and tokens[-1].isdigit():
            return int(tokens[-1])

    raise ValueError("Unable to determine origin_asn from RouteViews responses.")


def _extract_peer_count(peers_payload: dict[str, Any]) -> int:
    for key in ("peer_count", "count"):
        value = peers_payload.get(key)
        if isinstance(value, int) and value >= 0:
            return value
    peers = peers_payload.get("peers")
    if isinstance(peers, list):
        return len(peers)
    return 0


def _extract_captured_at(*payloads: dict[str, Any]) -> datetime:
    for payload in payloads:
        for key in ("captured_at", "timestamp", "updated_at"):
            raw = payload.get(key)
            if isinstance(raw, str) and raw.strip():
                return datetime.fromisoformat(raw.replace("Z", "+00:00"))
    return datetime.now(UTC)


def fetch_routing_snapshot(
    prefix: str,
    client: httpx.Client | None = None,
    base_url: str = DEFAULT_ROUTEVIEWS_BASE_URL,
) -> RoutingSnapshot:
    """Query RouteViews REST endpoints (/prefix/, /rpki, /rib/peers) and normalize output."""
    normalized_base = base_url.rstrip("/")
    owns_client = client is None
    http_client = client if client is not None else httpx.Client(timeout=15.0)

    try:
        prefix_response = http_client.get(
            f"{normalized_base}/prefix/",
            params={"prefix": prefix},
        )
        prefix_response.raise_for_status()
        prefix_payload: dict[str, Any] = prefix_response.json()

        rpki_response = http_client.get(
            f"{normalized_base}/rpki",
            params={"prefix": prefix},
        )
        rpki_response.raise_for_status()
        rpki_payload: dict[str, Any] = rpki_response.json()

        peers_response = http_client.get(
            f"{normalized_base}/rib/peers",
            params={"prefix": prefix},
        )
        peers_response.raise_for_status()
        peers_payload: dict[str, Any] = peers_response.json()
    finally:
        if owns_client:
            http_client.close()

    as_paths = _extract_as_paths(prefix_payload, peers_payload)
    origin_asn = _extract_origin_asn(prefix_payload, rpki_payload, as_paths)
    rpki_status = _normalize_rpki_status(
        rpki_payload.get("rpki_status") or rpki_payload.get("status") or rpki_payload.get("state")
    )
    rpki_detail = str(
        rpki_payload.get("rpki_detail")
        or rpki_payload.get("detail")
        or rpki_payload.get("description")
        or f"RPKI validation state: {rpki_status}"
    )
    collector = str(
        peers_payload.get("collector")
        or prefix_payload.get("collector")
        or "route-views2"
    )
    captured_at = _extract_captured_at(prefix_payload, peers_payload, rpki_payload)

    return RoutingSnapshot(
        prefix=str(prefix_payload.get("prefix") or prefix),
        origin_asn=origin_asn,
        rpki_status=rpki_status,
        rpki_detail=rpki_detail,
        peer_count=_extract_peer_count(peers_payload),
        observed_as_paths=as_paths,
        collector=collector,
        captured_at=captured_at,
    )


def main(argv: list[str] | None = None) -> int:
    """CLI entry point for capturing a normalized RouteViews RoutingSnapshot."""
    parser = argparse.ArgumentParser(
        description="Fetch a point-in-time RouteViews routing snapshot for a CIDR prefix.",
    )
    parser.add_argument("prefix", help="IPv4/IPv6 CIDR prefix to query (e.g., 203.0.113.0/24).")
    parser.add_argument(
        "--base-url",
        default=DEFAULT_ROUTEVIEWS_BASE_URL,
        help="RouteViews REST API base URL.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=None,
        help="Optional output JSON file path. Prints to stdout if omitted.",
    )
    args = parser.parse_args(argv)

    snapshot = fetch_routing_snapshot(prefix=args.prefix, base_url=args.base_url)
    formatted = json.dumps(snapshot.model_dump(mode="json"), indent=2) + "\n"

    if args.output is not None:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(formatted, encoding="utf-8")
    else:
        sys.stdout.write(formatted)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())

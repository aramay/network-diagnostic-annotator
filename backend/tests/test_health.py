"""HTTP-seam boundary tests for the FastAPI application."""

from datetime import UTC, datetime, timedelta

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def test_health_endpoint_returns_expected_contract() -> None:
    """GET /api/v1/health returns 200 OK with the expected JSON payload and UTC timestamp."""
    before_request = datetime.now(UTC) - timedelta(seconds=1)
    client = TestClient(create_app())

    response = client.get("/api/v1/health")

    after_request = datetime.now(UTC) + timedelta(seconds=1)
    assert response.status_code == 200

    payload = response.json()
    assert set(payload.keys()) == {"status", "service", "version", "timestamp"}
    assert payload["status"] == "ok"
    assert payload["service"] == "network-diagnostic-annotator-api"
    assert payload["version"] == "0.1.0"

    parsed_timestamp = datetime.fromisoformat(payload["timestamp"])
    assert parsed_timestamp.tzinfo is not None
    assert parsed_timestamp.utcoffset() == timedelta(0)
    assert before_request <= parsed_timestamp <= after_request


def test_cors_allows_configured_frontend_origin() -> None:
    """CORS headers allow requests and preflight checks from the configured local origin."""
    client = TestClient(create_app())
    allowed_origin = "http://localhost:5173"

    get_response = client.get("/api/v1/health", headers={"Origin": allowed_origin})
    assert get_response.status_code == 200
    assert get_response.headers.get("access-control-allow-origin") == allowed_origin

    preflight_response = client.options(
        "/api/v1/health",
        headers={
            "Origin": allowed_origin,
            "Access-Control-Request-Method": "GET",
        },
    )
    assert preflight_response.status_code == 200
    assert preflight_response.headers.get("access-control-allow-origin") == allowed_origin


def test_cors_rejects_unallowed_origin() -> None:
    """CORS omits allow-origin for unconfigured origins and rejects preflight requests."""
    client = TestClient(create_app())
    disallowed_origin = "https://untrusted.example.com"

    get_response = client.get("/api/v1/health", headers={"Origin": disallowed_origin})
    assert get_response.status_code == 200
    assert "access-control-allow-origin" not in get_response.headers

    preflight_response = client.options(
        "/api/v1/health",
        headers={
            "Origin": disallowed_origin,
            "Access-Control-Request-Method": "GET",
        },
    )
    assert preflight_response.status_code == 400
    assert "access-control-allow-origin" not in preflight_response.headers


def test_custom_settings_are_reflected_in_http_responses() -> None:
    """Custom Settings passed to create_app() control response metadata and CORS policy."""
    custom_origin = "http://localhost:4173"
    custom_settings = Settings(
        service_name="custom-diagnostic-api",
        service_version="0.2.0-test",
        cors_origins=[custom_origin],
    )
    client = TestClient(create_app(custom_settings))

    response = client.get("/api/v1/health", headers={"Origin": custom_origin})
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == custom_origin

    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "custom-diagnostic-api"
    assert payload["version"] == "0.2.0-test"

    default_origin_response = client.get(
        "/api/v1/health",
        headers={"Origin": "http://localhost:5173"},
    )
    assert "access-control-allow-origin" not in default_origin_response.headers


def test_unknown_routes_return_404() -> None:
    """Requests to unregistered paths return HTTP 404 Not Found."""
    client = TestClient(create_app())

    assert client.get("/api/v1/unknown").status_code == 404
    assert client.get("/nonexistent").status_code == 404

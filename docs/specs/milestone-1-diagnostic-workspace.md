Status: implemented

# Milestone 1: Thin End-to-End Diagnostic Workspace

## Problem Statement

With the Phase 1 foundation scaffold in place, **network-diagnostic-annotator** has a runnable FastAPI backend and React/shadcn/ui shell connected only by a health-check endpoint. Network engineers cannot yet inspect historical support tickets alongside point-in-time device configurations, data-plane telemetry, and external routing state, nor can they author and persist structured diagnostic reasoning that survives restarts.

At the same time, committing prematurely to live external databases, message brokers, or GraphQL before validating the core domain schemas and cross-layer annotation workflow risks costly rework. The platform needs a thin, fully offline, deterministic end-to-end diagnostic workspace built on clean adapter abstractions so real MRT routing timelines (Milestone 2), GraphQL aggregation (Milestone 3), and production backing stores plus ML dataset exports (Milestone 4) can plug in later without breaking API or UI contracts.

## Solution

Deliver the first end-to-end diagnostic annotation workflow across both backend and frontend while keeping the runtime 100% offline and deterministic:

- **Backend Domain & Ports/Adapters Layer:** Define core Pydantic domain models (`SupportTicket`, `DeviceConfigSnapshot`, `TelemetrySeries`, `RoutingContext`, `DiagnosticContext`, `DiagnosticAnnotation`) behind five `typing.Protocol` adapter interfaces (`TicketAdapter`, `ConfigAdapter`, `TelemetryAdapter`, `RoutingAdapter`, `AnnotationAdapter`) implemented first with local JSON fixture adapters and an append-only JSONL persistence adapter on disk.
- **Incremental Hybrid Data Fixtures:** Seed four cross-layer network incident scenarios combining synthetic support tickets, synthetic point-in-time device configs, and synthetic data-plane telemetry (latency, packet loss, interface errors) with committed local JSON routing snapshots modeled on the RouteViews REST API (`/prefix/`, `/rpki`, `/rib/peers`), accompanied by an optional standalone capture script to refresh snapshots from the live RouteViews REST API.
- **Forward-Compatible Routing Schema:** Structure `RoutingContext` upfront with two slots—`snapshot` (populated in Milestone 1) and `update_events` (empty in Milestone 1, populated via MRT/`pybgpkit` in Milestone 2)—so downstream API and UI contracts remain stable across milestones.
- **Three-Pane React Diagnostic Workspace:** Replace the placeholder workspace in `AppShell` with an interactive three-pane layout: (1) a filterable **Incident Queue**, (2) a synchronized **Correlated Context View** featuring Recharts telemetry visualizations, point-in-time device configuration, and external routing snapshot (keeping the BGP update timeline hidden while `update_events` is empty), and (3) a structured **Annotation Form** plus append-only revision history that persists to disk and reloads cleanly.

## User Stories

1. As a network engineer opening the platform, I want the application shell to load the interactive three-pane diagnostic workspace immediately alongside live backend health status, so that I can begin triaging incidents without navigating through placeholder pages.
2. As a network engineer triaging incidents, I want to see a scrollable Incident Queue listing historical support tickets with title, severity, timestamp, affected prefix/device, and annotation status (`unreviewed` or `annotated`), so that I can pick my next ticket quickly.
3. As a network engineer prioritizing my queue, I want to filter the Incident Queue by annotation status (`all`, `unreviewed`, `annotated`), so that I can focus on tickets that still need diagnostic reasoning or revisit already-annotated cases.
4. As a network engineer reviewing the queue, I want to see counts or clear visual badges distinguishing `unreviewed` vs. `annotated` tickets, so that I can track progress at a glance.
5. As a network engineer selecting a ticket from the Incident Queue, I want the Correlated Context View and Annotation Pane to load that ticket's full `DiagnosticContext` from the backend, so that all relevant evidence is synchronized to the selected incident.
6. As a network engineer switching between tickets, I want an inline loading state while the new ticket's diagnostic context is being fetched, so that I never mistake stale data from the previous ticket for the newly selected one.
7. As a network engineer encountering a backend failure while loading the queue or a ticket's context, I want a clear non-crashing error alert with a retry action, so that I can recover without losing the rest of the workspace.
8. As a network engineer investigating a ticket, I want to read the full support ticket details (ticket ID, customer-reported symptoms, severity, incident timestamp, affected site/device/prefix, and incident window), so that I understand what the customer experienced and when.
9. As a network engineer correlating device state, I want to inspect the point-in-time device configuration snapshot as it existed at the incident timestamp (device name, role, captured timestamp, recent change metadata, and formatted configuration block), so that I can spot misconfigurations or recent changes.
10. As a network engineer analyzing data-plane health, I want to view time-series telemetry charts rendered with Recharts for **latency**, **packet loss**, and **interface errors** across the incident window, so that spikes and degradations are immediately scannable alongside the ticket timestamp.
11. As a network engineer inspecting telemetry charts, I want hover tooltips and clear metric units/axes (e.g., ms, %, error count) plus an incident-time reference marker, so that I can correlate exact metric anomalies with when symptoms started.
12. As a network engineer checking control-plane routing health, I want to see the external RouteViews point-in-time routing snapshot (prefix, origin ASN, RPKI ROA validation state, peer visibility/RIB summary, and AS-path observations), so that I can determine whether an incident stems from external routing or local infrastructure.
13. As a network engineer inspecting routing context in Milestone 1, I want the BGP update timeline section to remain hidden when `update_events` is empty, so that the UI does not show confusing empty charts before Milestone 2 MRT archive ingestion is enabled.
14. As a network engineer practicing realistic cross-layer correlation, I want the seeded incidents to include both external routing failures (an RPKI invalid/hijack incident and a BGP path/peering anomaly) and local failures with healthy BGP routing (an interface packet-loss/errors incident and a device configuration change incident), so that every diagnosis requires inspecting multiple layers rather than assuming a routing fault.
15. As a network engineer recording my diagnosis, I want a structured Annotation Form capturing root cause category, supporting evidence references, ruled-out hypotheses, and free-text diagnostic reasoning, so that my tacit troubleshooting process becomes structured, queryable ML training data.
16. As a network engineer filling out the Annotation Form, I want to select a root cause category from a clear, validated taxonomy (such as RPKI invalid/hijack, BGP path/peering anomaly, interface degradation, configuration error, hardware fault, or other), so that labels remain consistent across annotators.
17. As a network engineer citing evidence, I want to record structured supporting evidence references (linking layer/source such as ticket, config, telemetry, or routing with a concise observation or reference), so that downstream models can trace conclusions back to specific signals.
18. As a network engineer documenting negative findings, I want to add one or more ruled-out hypotheses (e.g., "External BGP routing healthy; RPKI valid"), so that training records capture why alternative causes were eliminated.
19. As a network engineer submitting an incomplete annotation, I want clear client-side and server-side validation messages (e.g., requiring a valid root cause category and non-empty reasoning), so that malformed records are never persisted.
20. As a network engineer submitting a valid annotation, I want the backend to assign a unique annotation ID and UTC creation timestamp, append the record to the local JSONL file on disk, and return the saved record with HTTP `201 Created`, so that my work is durably recorded.
21. As a network engineer who has just submitted an annotation, I want the Incident Queue to immediately reflect the ticket's updated `annotated` status and the Annotation Pane to show my newly saved submission in the ticket's annotation history, so that I get immediate confirmation without reloading the page.
22. As a network engineer revisiting or revising an already-annotated ticket, I want to view all previously persisted annotations for that ticket in chronological/revision order and submit an additional annotation (append-only revision) without overwriting prior entries, so that multi-annotator perspectives and revision history are preserved.
23. As a network engineer refreshing the browser or restarting the backend server, I want all previously submitted annotations to reload from the persisted JSONL file and keep tickets marked `annotated`, so that diagnostic work survives restarts.
24. As a backend developer extending the platform in Milestone 2, I want `RoutingContext` to already define an `update_events` list field typed for `BgpUpdateEvent` (empty in Milestone 1) behind `RoutingAdapter`, so that adding `pybgpkit` MRT ingestion requires no breaking schema or UI changes.
25. As a backend developer extending the platform in Milestone 3, I want all REST routes to delegate to a clean diagnostic aggregation service composed from the five `typing.Protocol` adapters, so that mounting Strawberry GraphQL (`getDiagnosticContext`, `submitDiagnosticAnnotation`) reuses the exact same service and adapter layer.
26. As a backend developer extending the platform in Milestone 4, I want concrete local JSON/JSONL adapters cleanly separated from the `typing.Protocol` definitions, so that PostgreSQL, ClickHouse, Kafka/Redpanda, and mocked ticket-service adapters can be swapped in via configuration/wiring without altering domain logic.
27. As a data engineer validating schemas against real external data, I want an optional standalone script that fetches point-in-time snapshots from the RouteViews REST API (`/prefix/`, `/rpki`, `/rib/peers`) and writes normalized local JSON fixtures validated by our Pydantic models, so that offline fixtures stay faithful to real RouteViews responses.
28. As a developer or reviewer running the test suite locally, I want all backend and frontend tests to pass 100% offline using committed JSON fixtures and isolated temporary JSONL files, so that tests are fast, deterministic, and never depend on live RouteViews network access.
29. As a backend operator configuring runtime paths, I want the fixture directory path and annotations JSONL file path configurable via typed Pydantic settings with sensible local defaults, so that local runs and automated tests can point to isolated data locations cleanly.

## Implementation Decisions

- **Ports & Adapters Architecture (Backend):**
  - Define five `typing.Protocol` interfaces representing the platform's external boundaries: `TicketAdapter`, `ConfigAdapter`, `TelemetryAdapter`, `RoutingAdapter`, and `AnnotationAdapter`.
  - Provide concrete local-file implementations for Milestone 1: read-only JSON fixture adapters for tickets, device configs, telemetry series, and routing snapshots, plus an append-only JSONL file adapter for annotations (`AnnotationAdapter`) that creates its parent directory/file on first write, safely reads existing lines on startup/query, and returns annotations filtered by `ticket_id`.
  - Introduce a diagnostic aggregation service that composes all five adapters to list ticket summaries with derived annotation status (`unreviewed` vs. `annotated` + annotation count), assemble a correlated `DiagnosticContext`, and validate/persist new `DiagnosticAnnotation` records.
  - Wire the adapters and service inside the existing `create_app(settings)` factory, with `Settings` extended to include configurable local defaults for the fixtures directory and annotations JSONL file path (enabling zero-friction `tmp_path` isolation in tests).

- **Core Pydantic Domain Schemas (Backend):**
  - Define strict Pydantic v2 models covering:
    - `AnnotationStatus`: literal `"unreviewed" | "annotated"`.
    - `TicketSeverity`: literal `"low" | "medium" | "high" | "critical"`.
    - `RootCauseCategory`: literal taxonomy (`"rpki_invalid_or_hijack"`, `"bgp_path_or_peering_anomaly"`, `"interface_degradation"`, `"config_misconfiguration"`, `"hardware_fault"`, `"other"`).
    - `SupportTicket`: `ticket_id`, `title`, `summary`, `symptoms` (list of strings), `severity`, `created_at` (UTC datetime), `incident_window_start`, `incident_window_end`, `site`, `device_id`, `affected_prefix`.
    - `TicketSummary`: lightweight queue item containing key ticket fields plus derived `annotation_status` and `annotation_count`.
    - `DeviceConfigSnapshot`: `device_id`, `hostname`, `role`, `captured_at`, `last_change_summary`, `last_changed_at`, `config_snippet` (structured/formatted text block).
    - `TelemetryPoint` & `TelemetrySeries`: timestamped measurements for `latency_ms`, `packet_loss_pct`, and `interface_errors`, along with `device_id`, `interface_name`, and `unit`/metadata.
    - `RoutingSnapshot`: point-in-time external routing state normalized from RouteViews REST API (`/prefix/`, `/rpki`, `/rib/peers`)—including `prefix`, `origin_asn`, `rpki_status` (`"valid" | "invalid" | "not_found" | "unknown"`), `rpki_detail`, `peer_count`, `observed_as_paths`, `collector`, and `captured_at`.
    - `BgpUpdateEvent`: forward-compatible event model (`timestamp`, `event_type`, `prefix`, `peer_asn`, `as_path`, `collector`) reserved for Milestone 2 MRT ingestion.
    - `RoutingContext`: contains `snapshot: RoutingSnapshot` (populated in Milestone 1) and `update_events: list[BgpUpdateEvent]` (defaulting to empty list in Milestone 1).
    - `EvidenceReference`: structured reference with `source` (`"ticket" | "config" | "telemetry" | "routing"`) and `detail` (non-empty string).
    - `DiagnosticAnnotationCreate` & `DiagnosticAnnotation`: creation payload (`root_cause_category`, `evidence_references`, `ruled_out_hypotheses`, `reasoning`, optional `author` defaulting to `"network-engineer"`) and persisted record adding `annotation_id`, `ticket_id`, `revision` (1-indexed per ticket), and `created_at` (UTC datetime).
    - `DiagnosticContext`: aggregated response containing `ticket`, `device_config`, `telemetry`, `routing`, `annotations` (ordered list of persisted revisions), and `annotation_status`.

- **REST API Contracts (Versioned under `/api/v1`):**
  - Keep `GET /api/v1/health` unchanged.
  - `GET /api/v1/tickets`: returns list of `TicketSummary` ordered by incident timestamp descending, supporting an optional `status` query parameter (`unreviewed` | `annotated`) for server-side filtering.
  - `GET /api/v1/tickets/{ticket_id}/context`: returns `DiagnosticContext` (`200 OK`) including any persisted annotations, or `404 Not Found` when `ticket_id` does not exist.
  - `POST /api/v1/tickets/{ticket_id}/annotations`: accepts `DiagnosticAnnotationCreate`, validates with Pydantic (`422 Unprocessable Entity` on invalid payload), verifies ticket existence (`404 Not Found` if unknown), appends the new `DiagnosticAnnotation` record to JSONL via `AnnotationAdapter`, and returns `201 Created` with the persisted `DiagnosticAnnotation`.

- **Seeded Offline Fixtures & Optional RouteViews Capture Script:**
  - Commit four cross-layer incident scenarios as local JSON fixtures:
    1. **RPKI invalid / hijack:** RouteViews snapshot reports `invalid` RPKI state and unexpected origin ASN; latency/loss spike while local device config shows no recent changes.
    2. **BGP path / peering anomaly:** RouteViews snapshot shows suboptimal/elongated AS paths and reduced peer visibility; elevated latency with healthy local interface error counters.
    3. **Local interface degradation (healthy routing):** Telemetry shows sharp packet-loss and interface-error spikes; RouteViews snapshot shows `valid` RPKI and stable peer visibility.
    4. **Device configuration change issue (healthy routing):** Recent ACL/VLAN/QoS change visible in `DeviceConfigSnapshot` aligned with ticket onset and telemetry drop; RouteViews snapshot shows healthy external routing.
  - Provide an optional standalone Python CLI script using `httpx` that queries RouteViews REST endpoints (`/prefix/`, `/rpki`, `/rib/peers`) for a target prefix, validates/normalizes the response into `RoutingSnapshot`, and writes JSON fixture output. The backend runtime and tests never make live HTTP calls to RouteViews.

- **Frontend Three-Pane Diagnostic Workspace:**
  - Keep the top header and live backend connection badge in `AppShell`, and evolve the workspace body from the Phase 1 placeholder cards into a responsive three-pane layout:
    1. **Pane 1 — Incident Queue:** Filter tabs/buttons (`All`, `Unreviewed`, `Annotated`), ticket list items with severity and annotation status badges, active selection state, and empty/error states.
    2. **Pane 2 — Correlated Context View:** Displays the selected ticket's details and symptoms, a Recharts telemetry panel (interactive charts for latency, packet loss, and interface errors with tooltips and incident-window context), a monospace point-in-time device configuration card with recent change metadata, and an External Routing Snapshot card (prefix, origin ASN, RPKI badge, peer visibility, observed AS paths). Conditionally omits the BGP update timeline section whenever `routing.update_events` is empty.
    3. **Pane 3 — Annotation Form & History:** Structured form built with shadcn/ui primitives (select/inputs/textarea/badges/buttons) for root cause category, dynamic supporting evidence reference entries, dynamic ruled-out hypothesis entries, and free-text reasoning; shows submission loading/error/success feedback; renders the ticket's persisted annotation revision history below or above the form so past submissions remain visible on reload.
  - Extend the typed frontend API client module with `fetchTickets(status?, signal?)`, `fetchDiagnosticContext(ticketId, signal?)`, and `submitDiagnosticAnnotation(ticketId, payload, signal?)`, sharing normalized `ApiError` handling and runtime response checks.
  - Add Recharts plus any needed shadcn/ui form primitives (e.g., input, textarea, label, select/tabs/scroll-area as appropriate) while preserving strict TypeScript and clean Tailwind v4 theming.

## Testing Decisions

- **What Makes a Good Test:**
  - Tests assert strictly on external, caller- or user-observable behavior—HTTP status codes, JSON payload schemas, durable disk persistence across app restarts, and rendered UI flows—never internal adapter helper methods, private React state, or chart SVG internals.
  - Every automated test runs 100% offline, deterministically, and without external services or live network requests.

- **Testing Seams (Reusing Phase 1's Two Existing Seams):**
  1. **Backend HTTP Seam (FastAPI ASGI Boundary via `TestClient(create_app(settings))`):**
     - Reuse the existing `create_app(settings)` HTTP seam, injecting a `tmp_path` JSONL file path via `Settings` while reading the real committed local JSON fixtures through all five concrete `Protocol` adapters.
     - Coverage:
       - `GET /api/v1/tickets` returns all 4 seeded incidents initially marked `unreviewed`, and `status=unreviewed` / `status=annotated` filters accurately before and after submissions.
       - `GET /api/v1/tickets/{ticket_id}/context` returns complete correlated `DiagnosticContext` (ticket, config, telemetry points, `routing.snapshot`, empty `routing.update_events`, and `annotations`), and returns `404` for an unknown ticket ID.
       - `POST /api/v1/tickets/{ticket_id}/annotations` returns `201 Created` with generated `annotation_id`, `revision`, and UTC `created_at`; persists to the JSONL file so a brand-new `create_app(settings)` instance reloads the annotation inside `DiagnosticContext` and marks the ticket `annotated`; supports multiple append-only revisions (`revision: 1`, `revision: 2`) for the same ticket; returns `422` for invalid payloads (missing reasoning, invalid category) and `404` for unknown tickets.
     - Optional capture script verification: test the RouteViews normalization/capture helper through an `httpx.MockTransport` HTTP boundary with canned RouteViews REST payloads (zero live internet calls).
  2. **Frontend Application Seam (Rendered `<App />` with Network-Edge Stubbing):**
     - Reuse the existing Vitest + React Testing Library `<App />` seam stubbing only global `fetch` (plus a minimal jsdom `ResizeObserver` polyfill so Recharts renders cleanly in jsdom).
     - Coverage:
       - Loads and displays the Incident Queue alongside the live API health status badge, and filters tickets by `All` / `Unreviewed` / `Annotated`.
       - Selecting an incident fetches and displays the Correlated Context View (ticket symptoms, point-in-time device config, telemetry metrics section, and RouteViews routing snapshot) while confirming the BGP update timeline section is NOT rendered when `update_events` is empty.
       - Submitting a valid annotation sends `POST /api/v1/tickets/{ticket_id}/annotations`, updates the ticket badge to `Annotated`, and renders the saved annotation in the revision history; invalid submissions or failed API requests surface actionable error feedback without losing form input.

- **Prior Art:**
  - Directly extends the two canonical boundary suites introduced in Phase 1: the FastAPI `TestClient(create_app(...))` health contract suite and the Vitest `<App />` network-stubbed UI suite.

## Out of Scope

- **Milestone 2 — Historical MRT Archive Ingestion (`pybgpkit`):** No `.bz2` MRT parsing, no populated `RoutingContext.update_events`, and no rendered BGP update timeline panel.
- **Milestone 3 — GraphQL Aggregation Layer:** No Strawberry GraphQL schema, endpoint, or frontend GraphQL client; Milestone 1 stays on FastAPI REST endpoints.
- **Milestone 4 — Real Backing Stores & ML Export Pipeline:** No PostgreSQL, ClickHouse, Apache Kafka/Redpanda, Docker Compose stack, mocked Salesforce service, or downstream ML dataset exporter (training/eval JSONL formatting beyond raw append-only annotation persistence).
- **AI / LLM Features:** No LLM-generated draft diagnoses, pre-annotation, or benchmark evaluation scripts.
- **In-Place Annotation Editing / Deletion or Peer Review:** Annotations are strictly append-only in Milestone 1; no edit/delete endpoints, config diff viewer, or review/approval workflow.
- **Authentication, Authorization & Hosted Deployment:** Local-run single-engineer workflow only.
- **Playwright Browser E2E Suite:** Deferred until later multi-milestone workflows warrant browser automation.

## Further Notes

### Proposed Folder / File Plan for Milestone 1

Included here as the structural reference for implementing Milestone 1 (kept outside `Implementation Decisions` per template guidelines):

```text
network-diagnostic-annotator/
├── backend/
│   ├── pyproject.toml                       # Add any needed script/dev metadata (httpx already available; promote httpx to runtime dep if capture script uses it)
│   ├── .env.example                         # Document FIXTURES_DIR and ANNOTATIONS_FILE_PATH
│   ├── data/
│   │   ├── fixtures/
│   │   │   ├── tickets.json                 # 4 cross-layer synthetic support tickets
│   │   │   ├── configs.json                 # Point-in-time device config snapshots per ticket/device
│   │   │   ├── telemetry.json               # Time-series latency, packet loss, and interface error points
│   │   │   └── routing_snapshots.json       # Committed RouteViews-shaped point-in-time routing snapshots
│   │   └── annotations.jsonl                # Runtime append-only persistence file (gitignored; created on first write)
│   ├── scripts/
│   │   └── fetch_routeviews.py              # Optional standalone CLI to fetch /prefix/, /rpki, /rib/peers via httpx
│   ├── app/
│   │   ├── config.py                        # Add fixtures_dir and annotations_file_path settings
│   │   ├── main.py                          # Wire adapters & DiagnosticService in create_app(), mount tickets router
│   │   ├── schemas/
│   │   │   ├── health.py                    # Existing Phase 1 HealthResponse
│   │   │   └── diagnostic.py                # Core Pydantic models (SupportTicket, DeviceConfigSnapshot, TelemetrySeries, RoutingContext, DiagnosticContext, DiagnosticAnnotation, etc.)
│   │   ├── adapters/
│   │   │   ├── __init__.py
│   │   │   ├── protocols.py                 # typing.Protocol definitions (TicketAdapter, ConfigAdapter, TelemetryAdapter, RoutingAdapter, AnnotationAdapter)
│   │   │   └── local_json.py                # Concrete local JSON fixture adapters + append-only JSONL AnnotationAdapter
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   └── diagnostic.py                # DiagnosticService orchestrating the 5 adapters
│   │   └── api/
│   │       ├── __init__.py                  # Register tickets router alongside health router on api_v1_router
│   │       └── routes/
│   │           ├── health.py                # Existing GET /api/v1/health
│   │           └── tickets.py               # GET /tickets, GET /tickets/{ticket_id}/context, POST /tickets/{ticket_id}/annotations
│   └── tests/
│       ├── test_health.py                   # Existing Phase 1 HTTP-seam tests
│       ├── test_diagnostics.py              # HTTP-seam tests for tickets, context, JSONL persistence & restarts
│       └── test_fetch_routeviews.py         # Offline httpx.MockTransport tests for optional RouteViews capture script
└── frontend/
    ├── package.json                         # Add recharts (and any needed shadcn/ui Radix primitives)
    └── src/
        ├── App.tsx                          # Mount three-pane diagnostic workspace inside AppShell + live health status
        ├── lib/
        │   ├── api.ts                       # Add typed TicketSummary, DiagnosticContext, DiagnosticAnnotation & REST client functions
        │   └── labels.ts                    # Human-readable labels/variants for severities, RPKI states, and root cause categories
        ├── components/
        │   ├── ui/                          # Existing button/card/badge + input/textarea/label/select as needed
        │   ├── layout/
        │   │   └── AppShell.tsx             # Update header/shell for three-pane workspace layout
        │   └── workspace/
        │       ├── IncidentQueue.tsx        # Pane 1: filterable ticket queue with annotation status badges
        │       ├── ContextView.tsx          # Pane 2: ticket details, device config, Recharts telemetry charts, routing snapshot (hides BGP timeline when update_events is empty)
        │       ├── TelemetryCharts.tsx      # Recharts latency, packet loss, and interface error charts
        │       └── AnnotationPanel.tsx      # Pane 3: structured DiagnosticAnnotation form + persisted revision history
        ├── test/
        │   └── setup.ts                     # Add lightweight ResizeObserver polyfill for Recharts in jsdom
        └── __tests__/
            ├── App.test.tsx                 # Update/extend <App /> UI-seam tests for health + three-pane diagnostic workflow
            └── fixtures.ts                  # Reusable typed frontend test payloads matching backend contracts
```

### Runtime Data Hygiene Note
- Add `backend/data/annotations.jsonl` (runtime-generated local persistence file) to `.gitignore` during Milestone 1 implementation so local annotations created during manual testing do not dirty git status, while keeping `backend/data/fixtures/*.json` committed.

### Bridge to Milestones 2–4
- **Milestone 2 (`pybgpkit` MRT ingestion):** Populate `RoutingContext.update_events` via `RoutingAdapter` and conditionally reveal the BGP update timeline panel inside `ContextView` once `update_events.length > 0`.
- **Milestone 3 (Strawberry GraphQL):** Mount a GraphQL router on `create_app()` delegating `getDiagnosticContext(ticketId)` and `submitDiagnosticAnnotation` directly to `DiagnosticService`.
- **Milestone 4 (Postgres, ClickHouse, Kafka, ML Export):** Implement concrete backing-store adapters conforming to the five `Protocol` interfaces and add a dedicated ML training-data JSONL exporter.

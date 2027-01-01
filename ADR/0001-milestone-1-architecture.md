# ADR 0001: Milestone 1 Software Architecture (Code-Verified Snapshot)

- **Date:** 2026-12-31
- **Status:** Accepted
- **Diagram Source:** [./0001-milestone-1-architecture.mmd](./0001-milestone-1-architecture.mmd)

## Context

This ADR captures the as-built software architecture of **network-diagnostic-annotator** after Phase 1 (Foundation Scaffold) and Milestone 1 (Thin End-to-End Diagnostic Workspace), derived directly from inspecting source files, configuration, and entry points rather than design notes.

The system currently runs locally as two decoupled packages:
- A **React + TypeScript + Vite** SPA (`frontend/`) implementing a three-pane diagnostic workspace (Incident Queue, Correlated Context View with Recharts telemetry, and structured Annotation Panel) communicating over REST.
- A **Python + FastAPI + Pydantic** ASGI application (`backend/`) structured around five `typing.Protocol` ports (`TicketAdapter`, `ConfigAdapter`, `TelemetryAdapter`, `RoutingAdapter`, `AnnotationAdapter`) currently backed by local JSON fixture files and an append-only JSONL persistence file, plus an independent manual CLI script for fetching RouteViews REST snapshots.

## Architecture Diagram

See pure Mermaid source at [./0001-milestone-1-architecture.mmd](./0001-milestone-1-architecture.mmd).

```mermaid
flowchart TB
    subgraph Frontend["Frontend SPA (React + TypeScript + Vite)"]
        MainEntry["main.tsx (React Root)"]
        App["App.tsx (State & Orchestration)"]
        AppShell["AppShell.tsx (Header & Health Banner)"]
        IncidentQueue["IncidentQueue.tsx (Client-Side Filter & Selection)"]
        ContextView["ContextView.tsx (Ticket, Config & Routing Panels)"]
        TelemetryCharts["TelemetryCharts.tsx (Recharts Visualizations)"]
        AnnotationPanel["AnnotationPanel.tsx (Form & Revision History)"]
        ApiClient["lib/api.ts (Typed Fetch Client)"]
        ViteProxy["vite.config.ts (Vite Dev Proxy /api)"]

        MainEntry -->|"renders <App />"| App
        App -->|"props: connectionStatus, serviceInfo, onRetryHealth"| AppShell
        App -->|"props: tickets, filter, onSelectTicket"| IncidentQueue
        App -->|"props: context, status, onRetry"| ContextView
        ContextView -->|"props: telemetry, incidentTimestamp"| TelemetryCharts
        App -->|"props: ticketId, annotations, onSubmitAnnotation"| AnnotationPanel
        App -->|"fetchHealth, fetchTickets, fetchDiagnosticContext, submitDiagnosticAnnotation"| ApiClient
        ApiClient -->|"HTTP fetch /api/v1/* (dev relative URL)"| ViteProxy
    end

    subgraph Backend["Backend ASGI App (Python + FastAPI + Pydantic)"]
        AppFactory["main.py (create_app & CORSMiddleware)"]
        Settings["config.py (Settings via pydantic-settings)"]
        ApiV1["api/routes/__init__.py (api_v1_router /api/v1)"]
        HealthRoute["api/routes/health.py (GET /health)"]
        TicketsRoute["api/routes/tickets.py (Tickets & Annotations)"]
        DiagService["services/diagnostic.py (DiagnosticService)"]

        subgraph Adapters["adapters/local_json.py (implements adapters/protocols.py)"]
            TicketAdapter["LocalJsonTicketAdapter (TicketAdapter)"]
            ConfigAdapter["LocalJsonConfigAdapter (ConfigAdapter)"]
            TelemetryAdapter["LocalJsonTelemetryAdapter (TelemetryAdapter)"]
            RoutingAdapter["LocalJsonRoutingAdapter (RoutingAdapter)"]
            AnnotationAdapter["JsonlAnnotationAdapter (AnnotationAdapter)"]
        end

        AppFactory -->|"loads typed config"| Settings
        AppFactory -->|"mounts /api/v1"| ApiV1
        AppFactory -->|"wires 5 adapters into app.state.diagnostic_service"| DiagService
        ApiV1 -->|"includes health_router"| HealthRoute
        ApiV1 -->|"includes tickets_router"| TicketsRoute
        HealthRoute -->|"reads app.state.settings"| Settings
        TicketsRoute -->|"list_tickets, get_diagnostic_context, create_annotation"| DiagService
        DiagService -->|"list_tickets, get_ticket"| TicketAdapter
        DiagService -->|"get_config_for_ticket"| ConfigAdapter
        DiagService -->|"get_telemetry_for_ticket"| TelemetryAdapter
        DiagService -->|"get_routing_for_ticket"| RoutingAdapter
        DiagService -->|"list_annotations, append_annotation"| AnnotationAdapter
    end

    subgraph LocalStorage["Local Filesystem Storage (backend/data/)"]
        TicketsFile["fixtures/tickets.json"]
        ConfigsFile["fixtures/configs.json"]
        TelemetryFile["fixtures/telemetry.json"]
        RoutingFile["fixtures/routing_snapshots.json"]
        AnnotationsFile["annotations.jsonl (append-only)"]
    end

    subgraph StandaloneCLI["Standalone Manual CLI (Not Wired to Runtime)"]
        FetchScript["scripts/fetch_routeviews.py (CLI)"]
        RouteViewsAPI["External RouteViews REST API (https://api.routeviews.org)"]

        FetchScript -->|"HTTPS GET /prefix/, /rpki, /rib/peers (httpx)"| RouteViewsAPI
    end

    ViteProxy -->|"HTTP proxy to http://127.0.0.1:8000/api/*"| AppFactory
    TicketAdapter -->|"File Read JSON"| TicketsFile
    ConfigAdapter -->|"File Read JSON"| ConfigsFile
    TelemetryAdapter -->|"File Read JSON"| TelemetryFile
    RoutingAdapter -->|"File Read JSON (update_events=[])"| RoutingFile
    AnnotationAdapter -->|"Thread-Locked Read & Append JSONL"| AnnotationsFile
```

## Assumptions & Unverified Connections

1. **Vite Dev Proxy vs. Production API Routing:**
   - The `/api` → `http://127.0.0.1:8000` edge is only active during local `vite` dev server runs. In production builds (`vite build`), the client relies on `VITE_API_BASE_URL` or same-origin `/api/v1/*`, and no production reverse proxy exists in this repository.
   - **Check:** `frontend/vite.config.ts`, `frontend/src/lib/api.ts`, `backend/app/config.py`.
2. **Backend `?status=` Query Filter Is Unused by the Frontend UI:**
   - The backend supports `GET /api/v1/tickets?status=unreviewed|annotated` and `fetchTickets(status?)` accepts a status argument, but `App.tsx` calls `fetchTickets(undefined, controller.signal)` and filters tickets client-side inside `IncidentQueue.tsx`.
   - **Check:** `backend/app/api/routes/tickets.py`, `frontend/src/lib/api.ts`, `frontend/src/App.tsx`, `frontend/src/components/workspace/IncidentQueue.tsx`.
3. **BGP Update Timeline UI Branch Is Unreachable with Current Backend Adapter:**
   - `ContextView.tsx` conditionally renders a `BGP Update Timeline` section when `routing.update_events.length > 0`, but `LocalJsonRoutingAdapter.get_routing_for_ticket()` always returns `update_events=[]`.
   - **Check:** `frontend/src/components/workspace/ContextView.tsx`, `backend/app/adapters/local_json.py`.
4. **Live RouteViews REST API Connectivity & Fixture Sync Are Unverified / Manual:**
   - `fetch_routeviews.py` defines HTTPS `GET` calls to `https://api.routeviews.org` (`/prefix/`, `/rpki`, `/rib/peers`), but has only been tested offline via `httpx.MockTransport`. Live endpoint availability/response schemas are unverified, and the script is not wired into `backend/app/main.py` or auto-syncing `backend/data/fixtures/routing_snapshots.json` (manual `--output` CLI only).
   - **Check:** `backend/scripts/fetch_routeviews.py`, `backend/tests/test_fetch_routeviews.py`, `backend/app/main.py`.
5. **No Database, GraphQL, Kafka, or External Ticket System Exists in Runtime Code:**
   - Although planned in roadmap documents, `create_app()` currently wires only the local JSON fixture adapters and JSONL persistence adapter.
   - **Check:** `backend/app/main.py`, `backend/app/adapters/local_json.py`, `backend/app/adapters/protocols.py`.
6. **Unhandled `DiagnosticDataMissingError` HTTP Response Path:**
   - `DiagnosticService.get_diagnostic_context()` raises `DiagnosticDataMissingError` when a ticket exists in `tickets.json` without matching entries in `configs.json`, `telemetry.json`, or `routing_snapshots.json`, whereas `tickets.py` catches only `TicketNotFoundError` (leaving missing correlated fixture data as an unhandled HTTP 500).
   - **Check:** `backend/app/services/diagnostic.py`, `backend/app/api/routes/tickets.py`.

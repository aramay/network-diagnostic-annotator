Status: implemented

# Phase 1: Foundation Scaffold

## Problem Statement

As an engineer starting work on **network-diagnostic-annotator**—an annotation platform for network engineers to correlate historical telemetry, device configurations, and support tickets into structured diagnostic reasoning for ML training—the repository currently contains only a license, a minimal README, and a Python-oriented ignore file. There is no runnable backend service, no frontend application, no established design system, no typed API contract between client and server, and no automated test harness.

Without a clean, working local foundation that proves end-to-end communication between the frontend and backend, any attempt to build deeper capabilities—such as rich React annotation workflows, multi-source GraphQL data aggregation, or ML dataset export pipelines—risks ad-hoc project structure, inconsistent tooling, and fragile integration boundaries.

## Solution

Establish a clean, company-agnostic, local-first monorepo foundation consisting of a Python/FastAPI/Pydantic backend managed with `uv` and a React/TypeScript/Vite/shadcn/ui frontend managed with `npm`, connected through a minimal end-to-end vertical slice:

- A typed REST health-check endpoint on the FastAPI backend validated at runtime with Pydantic.
- A responsive, accessible application shell in React built with shadcn/ui primitives that displays placeholder workspace navigation for future network diagnostic workflows and live backend connectivity status (loading, connected/healthy, and unreachable/degraded with manual retry).
- Local development ergonomics (Vite dev proxy, typed environment configuration, CORS support, linting/type-checking, and updated README instructions) plus automated boundary tests establishing the repository's testing baseline.

This scaffold keeps the initial surface intentionally thin while establishing clean module boundaries so future phases can plug in GraphQL aggregation, external data-source adapters, structured diagnostic annotation schemas, and ML export pipelines without restructuring the foundation.

## User Stories

1. As a developer cloning the repository, I want clear local setup instructions in the README, so that I can install dependencies and start both backend and frontend servers in minutes without guessing commands.
2. As a developer running the project locally, I want the backend and frontend separated into distinct top-level packages, so that Python and JavaScript toolchains stay cleanly isolated.
3. As a backend developer, I want Python dependencies and virtual environments managed with `uv`, so that installs and command execution are fast and reproducible across machines.
4. As a frontend developer, I want dependencies and scripts managed with `npm`, so that standard Node tooling works out of the box without extra package manager setup.
5. As a developer inspecting the repository, I want all documentation, code, and UI copy to remain completely company-agnostic, so that the project stands on its own as a general-purpose open-source network diagnostic annotation platform.
6. As a developer committing changes, I want repository ignore rules to cover Node, Vite, macOS, and Python build artifacts, so that generated files and local secrets are never accidentally committed.
7. As a backend developer, I want the FastAPI application constructed through an application factory function, so that the app can be instantiated cleanly for both production serving and isolated automated tests.
8. As a backend developer, I want runtime configuration loaded and validated via Pydantic settings from environment variables with sensible local defaults, so that misconfigured ports, hosts, or CORS origins fail fast with clear errors.
9. As a developer configuring local environments, I want example environment variable files for both backend and frontend, so that all supported configuration options are self-documenting.
10. As a backend developer, I want a versioned REST health-check endpoint returning a Pydantic-validated JSON payload, so that runtime type checking is enforced from day one.
11. As an operator or frontend client, I want the health-check response to report service status, service name, version, and current UTC timestamp, so that I can immediately verify which backend instance is responding and that responses are fresh.
12. As a frontend developer, I want CORS middleware configured on the backend from typed settings, so that local browser requests from the Vite dev server succeed reliably without manual workarounds.
13. As a frontend developer, I want the Vite dev server configured to proxy API paths to the local FastAPI backend, so that the frontend can call relative API URLs during development without hardcoding backend hosts.
14. As a frontend developer, I want TypeScript strict mode enabled with clean path aliases, so that type errors are caught early and imports remain readable as the component tree grows.
15. As a frontend developer, I want shadcn/ui initialized with Tailwind CSS theme tokens and utility helpers, so that all current and future UI components follow a cohesive, accessible design system.
16. As a frontend developer, I want an initial set of reusable shadcn/ui primitives (such as button, card, and badge) installed, so that the application shell uses real design-system components rather than throwaway inline styles.
17. As a network engineer opening the application, I want to see a clean application shell with a clear header, workspace navigation placeholders (for upcoming support tickets, telemetry, device configurations, and annotations), and main content area, so that the platform's purpose and upcoming structure are immediately clear.
18. As a network engineer opening the application, I want to see a loading state while the frontend checks backend availability, so that I know the connection check is in progress rather than assuming the page is broken.
19. As a network engineer using the application while the backend is running, I want to see a clear "healthy/connected" status indicator displaying the backend service metadata (service name, version, and timestamp), so that I have confidence the full local stack is operational.
20. As a network engineer opening the application when the backend is stopped or unreachable, I want to see a clear non-crashing error/offline status indicator with an actionable explanation, so that I understand why live data is unavailable.
21. As a network engineer encountering a backend connectivity error, I want a retry button in the status panel, so that I can re-check backend health without reloading the entire browser page.
22. As a frontend developer, I want all backend calls encapsulated in a dedicated typed API client module whose response types mirror the backend Pydantic contract, so that future REST or GraphQL endpoints can be added in one predictable place.
23. As a frontend developer, I want the API client to handle non-2xx HTTP responses, network failures, and malformed JSON payloads gracefully, so that unexpected backend failures surface clean error states in the UI.
24. As a developer maintaining code quality, I want backend linting and formatting configured via `ruff` and automated tests runnable via `uv run pytest`, so that Python code stays clean and verified.
25. As a developer maintaining frontend quality, I want TypeScript type checking, production builds (`npm run build`), and automated UI tests (`npm test`) configured and passing, so that regressions are caught immediately.
26. As a backend architect planning Phase 2+, I want the REST routing layer cleanly separated from application bootstrap and schema definitions, so that future multi-source data resolvers (PostgreSQL, ClickHouse, support ticket APIs), a GraphQL endpoint, and ML event sinks can be added without rewriting the core app.
27. As a frontend architect planning Phase 2+, I want layout chrome cleanly separated from feature views and UI primitives, so that future diagnostic workspace views (ticket details, point-in-time configuration diffs, telemetry charts, and structured reasoning forms) can be mounted directly inside the existing shell.
28. As a reviewer evaluating the repository locally, I want both the backend test suite and frontend test suite to pass cleanly with zero external databases, Docker containers, or API keys required, so that verification is instant and friction-free.

## Implementation Decisions

- **Monorepo Layout:** Organize the repository into two cleanly separated top-level packages—a Python backend package and a TypeScript frontend package—accompanied by root-level documentation and shared ignore rules.
- **Company-Agnostic Framing:** All user-facing copy, README text, API metadata (such as service name `network-diagnostic-annotator-api`), and code comments must be strictly company-agnostic and focus solely on the network diagnostic annotation domain.
- **Backend Runtime & Tooling:**
  - Use Python (>=3.12) managed by `uv` with a committed lockfile for reproducible environments.
  - Use FastAPI for HTTP routing, Uvicorn as the ASGI server, Pydantic for runtime request/response validation, and `pydantic-settings` for typed environment configuration.
  - Include `pytest`, `httpx`, and `ruff` as backend development dependencies.
- **Backend Architecture & REST Contract (Phase 1):**
  - Expose an application factory (`create_app`) that wires typed settings, CORS middleware, and versioned REST routers. GraphQL is intentionally deferred to a later phase, so routers are structured cleanly to allow mounting a GraphQL endpoint alongside REST later without breaking existing contracts.
  - Expose `GET /api/v1/health` returning HTTP `200 OK` with a Pydantic-validated JSON object containing:
    - `status`: literal `"ok"`
    - `service`: string (e.g., `"network-diagnostic-annotator-api"`)
    - `version`: string (matching package version, e.g., `"0.1.0"`)
    - `timestamp`: ISO-8601 UTC timestamp string
  - CORS middleware allows the local Vite origin by default and is configurable via environment settings.
- **Frontend Runtime & Tooling:**
  - Use React with TypeScript (strict mode), Vite as the build tool and dev server, Tailwind CSS, and shadcn/ui (`ui.shadcn.com`) for accessible UI primitives and theme tokens, managed with `npm`.
  - Configure Vite with a path alias (`@/` mapped to the frontend source root) and a local development proxy forwarding `/api` requests to the local FastAPI server (defaulting to `http://localhost:8000`), with an optional environment variable override for custom API base URLs.
  - Include Vitest, React Testing Library, and jsdom as frontend test dependencies.
- **Frontend Architecture & User Interactions:**
  - Provide a dedicated typed API client module responsible for calling `GET /api/v1/health`, validating response status/shape, and returning structured results or normalized error messages.
  - Build a responsive application shell composed from shadcn/ui primitives (card, badge, button) featuring:
    - Application header identifying **Network Diagnostic Annotator**.
    - Navigation/sidebar placeholders clearly marked as upcoming sections (e.g., Support Tickets, Device Configs, Telemetry, Diagnostic Annotations) without faking domain data.
    - A live Backend Status panel that automatically fetches `/api/v1/health` on mount, displays a clear loading state while pending, displays status badge + service metadata when healthy, and displays a degraded/offline state with error details and a working **Retry** button when unreachable or returning an error.
- **Repository Hygiene:**
  - Extend the existing Python-oriented ignore configuration with Node (`node_modules/`), Vite build output (`dist/`), frontend test coverage artifacts, and macOS metadata (`.DS_Store`), while preserving existing ignores for local planning notes.
  - Update the root README with a concise, company-agnostic project overview, architecture summary, and step-by-step local run and test instructions for both backend and frontend.

## Testing Decisions

- **What Makes a Good Test:**
  - Tests must verify **external, user- or caller-observable behavior only**—HTTP status codes, JSON contract fields, CORS headers, and rendered UI states/interactions—never internal implementation details, private helper functions, or component state internals.
  - Tests must run fast, deterministically, and completely offline with zero external databases, containers, or third-party APIs required.
- **Testing Seams (Two Highest-Level Boundary Seams):**
  1. **Backend HTTP Seam (FastAPI ASGI Boundary):**
     - Tested module/boundary: the assembled FastAPI application returned by `create_app`, exercised through real HTTP requests via `pytest` and FastAPI's `TestClient` / `httpx`.
     - Coverage: `GET /api/v1/health` returns `200 OK` with valid Pydantic-conformant payload fields (`status`, `service`, `version`, valid ISO-8601 UTC `timestamp`), appropriate CORS headers for allowed origins, and `404` for unknown routes.
  2. **Frontend Application Seam (Rendered `<App />` with Network-Edge Stubbing):**
     - Tested module/boundary: the full rendered root React application (`<App />`) via Vitest and React Testing Library, stubbing only the outermost HTTP boundary (`fetch`).
     - Coverage: renders the company-agnostic application shell and upcoming section placeholders; shows a loading indicator while the health request is in flight; transitions to a healthy connected state displaying backend metadata on a `200` response; transitions to an offline/error state on network failure or non-2xx response; and re-triggers the health check and recovers cleanly when the user clicks **Retry**.
- **Prior Art:**
  - None—this is a greenfield repository with no existing test suites. These two boundary test suites establish the repository's canonical testing pattern for subsequent phases.

## Out of Scope

- **GraphQL API Layer:** Deferred to a later phase; Phase 1 uses FastAPI REST endpoints only.
- **Incident Datasets & Data Strategy:** No mock or real incident data (neither synthetic multi-layer scenarios nor BGPKIT/RouteViews/RIPE RIS BGP data) is included in Phase 1.
- **External Infrastructure & Persistence:** No PostgreSQL, ClickHouse, Apache Kafka, Salesforce API integration, or Docker Compose stack.
- **Diagnostic Annotation Domain & ML Pipeline:** No annotation data schema, form submission workflow, persistent storage of annotations, Kafka producer, or ML dataset exporter (JSONL/Parquet).
- **AI / LLM Features:** No LLM-assisted diagnosis, pre-annotation, or benchmark evaluation harness.
- **Version Control / Review Semantics:** No config diff viewers, annotation revision history, or peer-review/approval workflows.
- **Authentication, Authorization & Production Deployment:** No user login/RBAC and no hosted live demo deployment (local-run only for Phase 1).
- **Browser-Level E2E Harness (Playwright):** Deferred until multi-step interactive annotation workflows are introduced in Phase 2+.

## Further Notes

### Proposed Folder / File Plan to Scaffold

Included here as the agreed structural reference for implementing Phase 1 (kept outside `Implementation Decisions` per template guidelines):

```text
network-diagnostic-annotator/
├── README.md                         # Company-agnostic overview & local dev quickstart
├── .gitignore                        # Extend existing Python ignores with Node/Vite/macOS entries
├── backend/                          # Python + FastAPI + Pydantic (managed via uv)
│   ├── pyproject.toml                # Runtime deps (fastapi, uvicorn, pydantic, pydantic-settings) + dev deps (pytest, httpx, ruff)
│   ├── uv.lock
│   ├── .env.example                  # Sample local env vars (host, port, CORS origins)
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                   # App factory (create_app), CORS middleware, router mounting
│   │   ├── config.py                 # Typed Pydantic Settings
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   └── health.py             # HealthResponse Pydantic model
│   │   └── api/
│   │       ├── __init__.py
│   │       └── routes/
│   │           ├── __init__.py
│   │           └── health.py         # GET /api/v1/health
│   └── tests/
│       ├── __init__.py
│       └── test_health.py            # HTTP-seam tests against create_app()
└── frontend/                         # React + TypeScript + Vite + shadcn/ui (managed via npm)
    ├── package.json
    ├── package-lock.json
    ├── index.html
    ├── vite.config.ts                # @/ alias + dev proxy (/api -> FastAPI backend)
    ├── tsconfig.json
    ├── tsconfig.app.json
    ├── tsconfig.node.json
    ├── components.json               # shadcn/ui configuration
    ├── .env.example
    └── src/
        ├── main.tsx
        ├── App.tsx                   # App shell + live backend health status view
        ├── index.css                 # Tailwind CSS + shadcn/ui theme variables
        ├── lib/
        │   ├── utils.ts              # shadcn/ui cn() helper
        │   └── api.ts                # Typed API client for GET /api/v1/health
        ├── components/
        │   ├── ui/                   # Initial shadcn/ui primitives (e.g., button, card, badge)
        │   └── layout/
        │       └── AppShell.tsx      # Header, navigation/workspace placeholders, connection status badge
        └── __tests__/
            └── App.test.tsx          # UI-seam tests (loading, healthy, unreachable/retry)
```

### Local Toolchain Verified
- `uv 0.8.11`, `Python 3.14.6` (target `requires-python = ">=3.12"` in `pyproject.toml`), `Node v22.13.1`, `npm 11.20.0`.

### Bridge to Subsequent Phases
- **Backend extensibility:** Future phases can add adapter interfaces (tickets, configs, telemetry, event sink), mount a GraphQL router alongside REST, and attach persistence/streaming without modifying the Phase 1 app factory or health contract.
- **Frontend extensibility:** Future phases can replace the placeholder workspace panels inside the application shell with incident queues, synchronized telemetry charts, point-in-time configuration diffs, and structured diagnostic reasoning forms while reusing the shadcn/ui design system and API client layer.

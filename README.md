# network-diagnostic-annotator

Annotation platform for network engineers to correlate historical telemetry, device configs, and support tickets into structured diagnostic reasoning for ML training.

## Architecture (Phase 1 Foundation)

This repository is organized as a local-first two-package monorepo providing a minimal end-to-end vertical slice:

- **`backend/`** — Python + FastAPI + Pydantic REST service managed with [`uv`](https://docs.astral.sh/uv/). Exposes a runtime-validated `GET /api/v1/health` endpoint with CORS and typed environment settings, structured to extend cleanly with GraphQL aggregation, external data-source adapters, and ML event pipelines in later phases.
- **`frontend/`** — React + TypeScript + Vite application styled with [shadcn/ui](https://ui.shadcn.com/) and Tailwind CSS, managed with `npm`. Provides the application shell, upcoming domain workspace placeholders, and a live backend connectivity status view via Vite's `/api` dev proxy.

## Prerequisites

- **Python 3.12+** and **`uv`**
- **Node.js 20+** and **`npm`**

## Local Development

### 1. Start the Backend (`backend/`)

```bash
cd backend
cp .env.example .env   # optional; defaults work out of the box
uv sync
uv run uvicorn app.main:app --reload
```

The API listens on `http://127.0.0.1:8000` (health check at `http://127.0.0.1:8000/api/v1/health`).

### 2. Start the Frontend (`frontend/`)

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://127.0.0.1:8000`.

## Testing & Verification

### Backend

```bash
cd backend
uv run pytest
uv run ruff check .
```

### Frontend

```bash
cd frontend
npm test
npm run typecheck
npm run build
```

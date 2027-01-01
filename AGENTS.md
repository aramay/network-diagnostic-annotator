# AGENTS.md — Repository Guide for Coding Agents

## Project Overview
`network-diagnostic-annotator` is a company-agnostic, local-first annotation platform for network engineers to correlate historical telemetry, device configurations, external routing state, and support tickets into structured diagnostic reasoning for ML training.

## Where to Start in a Fresh Session
1. Read the latest implemented spec(s) in `docs/specs/` (currently `docs/specs/phase-1-foundation-scaffold.md` and `docs/specs/milestone-1-diagnostic-workspace.md`).
2. Read the latest code-verified architecture snapshot in `ADR/` (currently `ADR/0001-milestone-1-architecture.md`).
3. If present locally (gitignored), check `.scratch/HANDOFF.md` for live session handoff and the next milestone to start.

## Stack & Structure
- `backend/` — Python (>=3.12), FastAPI, Pydantic v2, `pydantic-settings`, managed with `uv`.
  - Uses Ports & Adapters (`app/adapters/protocols.py` defines `TicketAdapter`, `ConfigAdapter`, `TelemetryAdapter`, `RoutingAdapter`, `AnnotationAdapter`; `app/adapters/local_json.py` provides local JSON/JSONL implementations).
  - Wired through `create_app(settings)` in `app/main.py`.
- `frontend/` — React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, shadcn/ui, Recharts, managed with `npm`.
  - Dev server proxies `/api/*` to `http://127.0.0.1:8000` (`vite.config.ts`).

## Repository Conventions
- **Company-agnostic:** Keep all tracked code, docs, specs, ADRs, fixtures, and commit messages strictly company-agnostic.
- **Spec lifecycle (`.agents/skills/to-spec/SKILL.md`):**
  - Draft active specs in `.scratch/<feature-slug>/spec.md` with `Status: ready-for-agent` (Mode A, gitignored).
  - After implementation and verification, promote to `docs/specs/<feature-slug>.md` with `Status: implemented` (Mode C) and remove `.scratch/<feature-slug>/`.
- **Architecture Decision Records (`.agents/skills/adr-architecture-diagram/SKILL.md`):**
  - Use matching four-digit numbered stems in `ADR/`: `ADR/NNNN-<slug>.mmd` (pure Mermaid, no markdown fences or prose) and `ADR/NNNN-<slug>.md` (ADR context, fenced Mermaid diagram + link to `.mmd`, and assumptions/unverified connections citing file paths).
  - Never overwrite an existing numbered ADR unless explicitly asked.
- **Testing seams:** Prefer testing external behavior at the two existing boundary seams—FastAPI ASGI HTTP (`TestClient(create_app(settings))` with `tmp_path` isolation) and rendered `<App />` in Vitest with network-edge `fetch` stubbing. All automated tests must run 100% offline.
- **Git hygiene:** `backend/data/annotations.jsonl` and `.scratch/` are gitignored; `backend/data/fixtures/*.json` are committed.

## Verification Commands
```bash
# Backend
cd backend && uv run pytest -v && uv run ruff check .

# Frontend
cd frontend && npm test && npm run typecheck && npm run build
```

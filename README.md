# CareBoard — Healthcare Dashboard

Patient management dashboard: **React + TypeScript (Vite)** frontend, **FastAPI** backend, **PostgreSQL**.

## Run it

```bash
docker compose up --build
```

| Service  | URL                          |
|----------|------------------------------|
| App      | http://localhost:5173        |
| API docs | http://localhost:8000/docs   |

On start the backend runs Alembic migrations and seeds 22 patients (with notes) if the table is empty.
Both services hot-reload from your local source. Config is optional: `cp .env.example .env` to override defaults.

Production-style build (nginx, no hot reload, on :8080):
`docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build`

Reset the database: `docker compose down -v`.

### Without Docker
```bash
# backend (needs a running Postgres; set DATABASE_URL, see backend/.env.example)
cd backend && pip install -r requirements.txt
alembic upgrade head && uvicorn app.main:app --reload
# frontend
cd frontend && npm ci && npm run dev   # proxies /api -> localhost:8000
```

### Tests & checks
```bash
cd backend && pytest          # API tests (in-memory SQLite)
cd frontend && npm run lint && npm test && npm run build
```
CI (`.github/workflows/ci.yml`) runs all of the above.

## API

| Method | Path | Notes |
|---|---|---|
| GET | `/health` | `{"status":"ok"}` |
| GET | `/patients` | `page`, `page_size` (≤100), `search`, `status`, `sort_by` (name/age/last_visit/status/created_at), `order` |
| GET/PUT/DELETE | `/patients/{id}` | PUT is a full replace |
| POST | `/patients` | 201 + `Location` header |
| GET/POST | `/patients/{id}/notes` | POST body: `text`, optional `timestamp` (defaults to now) |
| DELETE | `/patients/{id}/notes/{note_id}` | 404 if the note belongs to another patient |
| GET | `/patients/{id}/summary` | Identifiers, conditions, allergies, narrative from notes |

Errors: `404` unknown resource, `422` validation (FastAPI's field-level `detail`, which the UI maps onto form fields).

## Decisions

**Backend**
- SQLAlchemy 2 + **Alembic** migrations (the schema is reproducible, not `create_all`). Seeding is idempotent.
- Pagination, search, filtering and sorting happen in SQL; the list endpoint never loads the whole table. Indexed on name and status.
- Age is computed from date of birth, never stored, so it can't go stale. Sorting by age sorts on DOB (inverted).
- Validation lives in Pydantic (email, phone, blood type enum, no future dates, trimmed names/lists).
- `/summary` is **template-based**: deterministic, offline, no API key. It is isolated in `app/summary.py` and returns `generated_by`, so an LLM implementation can replace it without touching the endpoint or UI.
- Allergies/conditions are JSON arrays: simple for this scope; would become tables if they needed codes or querying.
- Request-logging middleware; CORS configured from env.

**Frontend**
- **TanStack Query** for server state (caching, `keepPreviousData` so the list doesn't flash while paging/typing, invalidation after mutations). No global client store: there's no client-only state worth one. List filters live in the **URL**, so views are shareable and survive refresh.
- **React Router**, route-level `lazy` code splitting. **react-hook-form + zod** for forms. Plain CSS with variables (responsive layout, dark/light theme); no component library, to keep the bundle small.
- Search is debounced (300 ms) and non-blocking: the previous results stay on screen while the new request runs. Server-side pagination (15/page) keeps 100+ patients cheap; virtualization would be redundant.
- Errors: a typed `ApiError`/`NetworkError` layer. Network failures show a retryable message; server 422s are mapped to the matching form fields; unknown patient IDs render the 404 page.
- Below 800px the sidebar becomes a drawer and the table becomes stacked cards.

**Stretch goals chosen:** Alembic migrations, sorting/filtering query params, request logging, API + component tests, CI config, hot reload in Docker, code splitting, dark mode.

## Limitations / next steps
- No authentication or audit logging, which a real PHI system requires (the brief anticipates multiple user types).
- Notes can't be edited; deletion is hard delete. Patient delete cascades to notes.
- No E2E tests; the frontend has component tests for notes only.

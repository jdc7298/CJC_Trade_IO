# ADR 0012: Host the simulated tester API in the Next.js app

- Status: Proposed
- Date: 2026-12-24

## Context

The local simulated platform runs Next.js in `apps/web` and FastAPI in `apps/api`. The web app previously rewrote `/backend` to FastAPI on `127.0.0.1:8000`.

A published Grok Build web app can host the Next.js site and platform Postgres. It cannot run a separate FastAPI process. Publishing the current rewrite would leave login, dashboard, research, charts, daily opt-in, paper trading, account history, staff, and admin without an API.

Chris chose to adapt the app so a tester URL can run the API and database. This proposal records that hosting change. It does not authorize live trading, real deposits, paid services, or production financial deployment.

## Proposal

- Serve the simulated tester API from Next.js route handlers under `/backend`.
- Keep the existing JSON contract, session cookie, simulated labels, and live-order refusal.
- Declare platform Postgres with `apps/web/cursor-app.json` and apply additive SQL migrations from `apps/web/migrations/`.
- Keep FastAPI in `apps/api` for local OpenAPI, pytest, and the existing CI `api-tests` job.
- Keep seeded tester passwords off the login screen outside local development.

## Consequences if later accepted

- A published tester URL can run login and the simulated customer, staff, and admin flows against platform Postgres.
- Local FastAPI remains available. The hosted Next.js API is a second runtime of the same simulated contract, not a live brokerage service.
- Versioned SQL migrations now exist for the hosted app. Local FastAPI startup still uses SQLAlchemy `create_all` until a later migration increment unifies them.
- ADR 0007 stays Proposed. This record changes how a tester URL hosts the API; it does not select a paid cloud vendor.

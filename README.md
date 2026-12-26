# CJC_Trade_IO

Local simulated trading platform. This repository runs without paid services, live brokerage connections, real deposits, or live trading.

Grok, ChatGPT, Codex, and other coding tools must follow [`AGENTS.md`](AGENTS.md) before changing this repository.

Architecture and product documents live in [`docs/`](docs/README.md). Collaboration rules live in [`docs/operations/collaboration.md`](docs/operations/collaboration.md).

## What runs locally

- Next.js web app in `apps/web`, including the simulated `/backend` API used by a hosted tester URL
- FastAPI backend in `apps/api` for local OpenAPI and pytest
- PostgreSQL for local FastAPI development and tests
- Platform Postgres or local PGlite for the Next.js hosted API
- Local email/password authentication with hashed passwords
- Customer and admin roles
- Provider-independent interfaces for brokerage, market data, and AI

Simulated balances are labeled `SIMULATED BALANCE — not a brokerage balance`. Market data in this build is **synthetic sample data**, labeled as not live and not licensed customer-display data. AI stays unavailable unless a local mock is enabled. Live orders are rejected.

## Prerequisites

- Python 3.12+
- Node.js 22+
- PostgreSQL 16, either installed locally or started with Docker Compose

No paid API keys are required.

## Setup

```bash
cp .env.example .env
./scripts/setup-local.sh
```

If PostgreSQL is not installed yet:

```bash
# Ubuntu/Debian
sudo apt-get install postgresql postgresql-contrib
sudo service postgresql start
```

Or, if Docker is already available:

```bash
docker compose up -d postgres
```

Then create the local databases if the setup script could not do it with the `postgres` OS user:

```sql
CREATE USER cjc WITH PASSWORD 'cjc_local_dev';
CREATE DATABASE cjc_trade OWNER cjc;
CREATE DATABASE cjc_trade_test OWNER cjc;
```

The values in `.env.example` are local development defaults. Do not reuse them outside local development, and do not commit a real `.env`.

## Run

The web tester can run by itself. `./scripts/run-web.sh` serves the UI and `/backend` from Next.js. If `DATABASE_URL` is unset, the web app uses a local PGlite database.

```bash
./scripts/run-web.sh
```

FastAPI remains available for local OpenAPI and the existing pytest suite:

```bash
./scripts/run-api.sh
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

Seeded development accounts:

- Customer: `user@cjc.local` / `UserDev123!`
- Admin: `admin@cjc.local` / `AdminDev123!`

API health check: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

## Tests

```bash
./scripts/run-tests.sh
```

## Out of scope until Chris approves

Live brokerage, real deposits and withdrawals, paid market data, paid AI providers, Redis, cloud deployment, and production financial services are not included.

Customer web routes include login, stocks and trends, research, charts, the daily practice join, paper trading, education placeholder, and simulated account history. The practice join uses each person's own simulated balance and stays labeled as not live trading and not real money. The customer and staff web layouts are usable at phone and tablet widths. Testers should treat every balance as labeled paper cash. This is not live trading and not real money. Charts use TradingView Lightweight Charts (Apache 2.0) with attribution. Seeded development passwords appear on the login screen only for local development. A published tester URL is expected to host this Next.js app and its database; this repository change does not publish or deploy it. The Expo mobile foundation is documented as next in `docs/planning/mobile-next.md`.

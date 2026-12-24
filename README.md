# CJC_Trade_IO

Local Phase 1 technical foundation. This repository runs without paid services, live brokerage connections, deposits, or live trading.

Architecture and product documents belong in `docs/` and are maintained separately from this application foundation.

## What runs locally

- Next.js web app in `apps/web`
- FastAPI backend in `apps/api`
- PostgreSQL for development and tests
- Local email/password authentication with hashed passwords
- Customer and admin roles
- Stub interfaces for brokerage, market data, and AI

Stub brokerage balances are labeled `SIMULATED BALANCE — not a brokerage balance`. Market data and AI stubs return unavailable results. Live orders are rejected.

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

In one terminal:

```bash
./scripts/run-api.sh
```

In another terminal:

```bash
./scripts/run-web.sh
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

The tests cover authentication, role checks, and the rule that simulated balances stay labeled and cannot be presented as brokerage balances.

## Out of scope for this foundation

Live brokerage, deposits, withdrawals, paid market data, paid AI providers, Redis, mobile apps, and cloud deployment are not included.

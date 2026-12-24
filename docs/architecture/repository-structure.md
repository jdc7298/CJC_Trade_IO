# Repository structure

## Current state

The repository is a small monorepo with a running local simulated app. It is not yet split into the full modular layout.

```text
/
  AGENTS.md                 Shared instructions for Grok, ChatGPT, and Codex
  README.md                 Local run instructions
  docs/                     Product, architecture, decisions, compliance, planning
  apps/
    web/                    Next.js customer web, staff and admin screens, and the hosted simulated `/backend` API
    api/                    FastAPI backend: auth, market, paper finance, intelligence, staff
    mobile/                 Placeholder README; Expo app not started
    admin/                  Placeholder README; staff and admin UI still in apps/web
    intelligence/           Placeholder README; engine still in apps/api
    research/               Placeholder README
  packages/                 Placeholder READMEs; domain code still in apps/api and apps/web
  db/migrations/            Placeholder README; local FastAPI still uses SQLAlchemy create_all
                            Hosted tester schema lives in `apps/web/migrations/`
  scripts/                  Local setup, run, and test helpers
  .github/workflows/        CI: api-tests and web-lint
  docker-compose.yml        Local PostgreSQL
```

Inside `apps/api`, the current modules already cover several planned packages:

| Concern | Current location |
|---|---|
| Backend APIs | `apps/api/app/routers` |
| AI engine | `apps/api/app/intelligence`, `apps/api/app/providers/ai.py` |
| Market data | `apps/api/app/market`, `apps/api/app/providers/market_data.py` |
| Trading / paper finance | `apps/api/app/finance`, paper routes |
| Brokerage adapter | `apps/api/app/providers/brokerage.py` |
| Risk math | `apps/api/app/intelligence/risk.py` |
| Compliance / audit / roles | `apps/api/app/audit.py`, `roles.py`, admin and staff routes |
| Customer web | `apps/web` customer routes |
| Admin command center | `apps/web` `/staff` and `/admin` |

There is no Expo app and no extracted `packages/` code yet. Local FastAPI schema creation still uses SQLAlchemy `create_all`. The hosted Next.js tester app applies SQL migrations from `apps/web/migrations/`.

## Target modular monorepo

The target layout keeps one repository and separates deployable apps from shared packages. This is the planned shape. It is not a license to move the running app in an unrelated pull request.

```text
/
  AGENTS.md
  README.md
  docs/
  apps/
    web/                    Customer web
    mobile/                 Expo mobile client
    admin/                  Admin command center
    api/                    Backend APIs
    intelligence/           AI engine
    research/               Quant research
  packages/
    shared/                 Shared types and utilities
    trading/                Paper and later gated order handling
    brokerage/              Provider-independent brokerage adapter
    risk/                   Deterministic validation, exposure, limits
    compliance/             Audit, flags, regulatory gates
    billing/                Subscription entitlements; live charges gated
  db/
    migrations/             Versioned schema migrations
    seeds/                  Mock and development seed data only
  engines/
    lean/                   QuantConnect LEAN integration, when evaluated
  infra/                    Environment definitions, when approved
  .github/workflows/
```

## Current versus planned

| Target area | Today | Planned folder | Move now? |
|---|---|---|---|
| Customer web | Implemented in `apps/web` | `apps/web` | No |
| Mobile | Not implemented; see [../planning/mobile-next.md](../planning/mobile-next.md) | `apps/mobile` | Placeholder README only |
| Admin command center | Staff and admin pages inside `apps/web` | `apps/admin` | Placeholder README only |
| Backend APIs | FastAPI in `apps/api`; hosted tester routes in `apps/web` `/backend` | `apps/api` | No |
| AI engine | Modules inside `apps/api` | `apps/intelligence` | Placeholder README only |
| Quant research | No separate app | `apps/research` | Placeholder README only |
| Trading | Paper finance inside `apps/api` | `packages/trading` | Placeholder README only |
| Brokerage | Mock adapter inside `apps/api` | `packages/brokerage` | Placeholder README only |
| Risk | Deterministic checks inside `apps/api` | `packages/risk` | Placeholder README only |
| Compliance | Audit, roles, and live-flag refusal inside `apps/api` | `packages/compliance` | Placeholder README only |
| Billing | Not implemented; live charges gated | `packages/billing` | Placeholder README only |
| Shared packages | Types live in API schemas and web helpers | `packages/shared` | Placeholder README only |
| Migrations | Local FastAPI uses `create_all`; hosted tester app applies `apps/web/migrations/` | `db/migrations` | Hosted SQL exists; repo-level folder still a placeholder |

The current layout is close enough to keep the running app where it is. Placeholders record the target without breaking local setup, CI, or tester flows.

A later extraction pull request may move one area at a time if tests stay green and docs are updated in the same change.

## Documentation ownership

`docs/` is the architecture and product record. Implementation changes that alter behavior, schema, or gates must update the matching document in the same change.

Collaboration rules live in [`../../AGENTS.md`](../../AGENTS.md) and [`../operations/collaboration.md`](../operations/collaboration.md).

## Rules

- No secrets in the repository.
- No live brokerage credentials in development defaults.
- Mock and simulated data must be labeled in seeds and fixtures.
- Provider SDKs live behind adapters.
- Live feature flags default to off in every environment until approval.
- Historical materials from the previous organization are not copied into application code, branding, or seed data.
- Do not duplicate an existing app or package under a second name.

## Branching and review

Source control is GitHub. The default branch is `main`. Documentation and application work land through pull requests. See [../operations/collaboration.md](../operations/collaboration.md) and [../operations/deployment-strategy.md](../operations/deployment-strategy.md).

# Repository structure

## Current state

The repository currently contains this documentation set and a short root README pointer. The application scaffold is a separate workstream and is not created by this documentation change.

## Intended layout

The following layout is the **proposed** structure for later implementation. Names may be adjusted when the scaffold lands, as long as documentation, application code, tests, and infrastructure stay separable.

```text
/
  README.md                 Short pointer to docs
  docs/                     Product, architecture, decisions, compliance, planning
  apps/
    web/                    Proposed Next.js customer and staff web app
    mobile/                 Proposed Expo app, later
    api/                    Proposed application API
    intelligence/           Proposed Python intelligence and research services
  packages/
    domain/                 Shared domain types: accounts, orders, allocations
    adapters/
      brokerage/            Provider-independent brokerage interface and implementations
      market-data/          Provider-independent market data interface
      ai/                   Provider-independent model interface
    risk/                   Deterministic validation, exposure, limits
    ledger/                 Simulated ledger postings
  engines/
    lean/                   Proposed QuantConnect LEAN integration, when evaluated
  db/
    migrations/             Schema migrations
    seeds/                  Mock and development seed data only
  tests/
  infra/                    Environment and deployment definitions, when approved
  .github/workflows/        Proposed CI
```

## Documentation ownership

`docs/` is the architecture and product record. Implementation changes that alter behavior, schema, or gates must update the matching document in the same change.

## Rules

- No secrets in the repository.
- No live brokerage credentials in development defaults.
- Mock and simulated data must be labeled in seeds and fixtures.
- Provider SDKs live behind adapters.
- Live feature flags default to off in every environment until approval.
- Historical materials from the previous organization are not copied into application code, branding, or seed data.

## Branching and review

Source control is GitHub. The default branch is `main`. Documentation and later application work land through pull requests. Deployment strategy is in [../operations/deployment-strategy.md](../operations/deployment-strategy.md).

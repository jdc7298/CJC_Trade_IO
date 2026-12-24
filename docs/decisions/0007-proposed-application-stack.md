# ADR 0007: Application stack

- Status: Proposed
- Date: 2026-12-24

## Context

The approved direction lists a stack to evaluate: Next.js and TypeScript; React Native and Expo; Python and FastAPI; PostgreSQL and Supabase; Redis; WebSockets; QuantConnect LEAN; TradingView Lightweight Charts; GitHub; Docker; GitHub Actions; Sentry.

These items are candidates. They are not selected or purchased.

Official financial-infrastructure research dated 2026-12-24 cited published licenses: Next.js MIT; Expo SDK MIT; FastAPI MIT; LEAN Apache 2.0 with commercial engine use published as allowed; Lightweight Charts Apache 2.0 with TradingView attribution required; Sentry web app FSL-1.1-Apache-2.0 and SDKs MIT. LEAN’s engine license is not a market-data license. See [../providers/financial-infrastructure-comparison.md](../providers/financial-infrastructure-comparison.md).

## Proposal

Evaluate that stack for licensing, cost, security, scalability, reliability, complexity, and longevity. Prefer a small initial footprint: web, API, PostgreSQL, and mock adapters before Redis, mobile, or LEAN if those are not yet needed.

## Open points

- Lightweight Charts still needs licensed market data before customer display.
- LEAN local data and QuantConnect US Equity downloads are separate paid or licensed data questions.
- Mobile can follow the web foundation.
- Chris's approval is required before paid services.
- AWS, Redis, GitHub, and Docker commercial terms were outside the assigned provider research and remain unknown.

## Consequences if later accepted

The repository structure in [../architecture/repository-structure.md](../architecture/repository-structure.md) matches this proposal. Until acceptance, implementation may use the proposal as a working default only where Chris or the coordinating plan has allowed foundation work, and still without paid vendor lock-in.

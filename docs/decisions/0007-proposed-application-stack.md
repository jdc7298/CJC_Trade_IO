# ADR 0007: Application stack

- Status: Proposed
- Date: 2026-12-24

## Context

The approved direction lists a stack to evaluate: Next.js and TypeScript; React Native and Expo; Python and FastAPI; PostgreSQL and Supabase; Redis; WebSockets; QuantConnect LEAN; TradingView Lightweight Charts; GitHub; Docker; GitHub Actions; Sentry.

These items are candidates. They are not selected, licensed, or purchased.

## Proposal

Evaluate that stack for licensing, cost, security, scalability, reliability, complexity, and longevity. Prefer a small initial footprint: web, API, PostgreSQL, and mock adapters before Redis, mobile, or LEAN if those are not yet needed.

## Open points

- Confirm charting license terms from official sources before customer display.
- Confirm LEAN license and operating model before adoption.
- Mobile can follow the web foundation.
- Chris's approval is required before paid services.

## Consequences if later accepted

The repository structure in [../architecture/repository-structure.md](../architecture/repository-structure.md) matches this proposal. Until acceptance, implementation may use the proposal as a working default only where Chris or the coordinating plan has allowed foundation work, and still without paid vendor lock-in.

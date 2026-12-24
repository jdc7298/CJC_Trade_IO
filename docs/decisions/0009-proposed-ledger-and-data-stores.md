# ADR 0009: Ledger and data stores

- Status: Proposed
- Date: 2026-12-24

## Context

The approved direction lists PostgreSQL or TigerBeetle for the ledger, and Supabase/PostgreSQL for the app database. Live customer cash will sit at the broker, not in a company pool.

## Proposal

Use PostgreSQL for application data. Implement the simulated ledger in PostgreSQL with balanced postings unless evaluation shows TigerBeetle is needed for correctness or scale. Revisit before any high-volume live posting design.

Supabase is a proposed hosting and auth-adjacent platform for PostgreSQL, not a decided vendor. Official research dated 2026-12-24 cites Supabase Free at $0/month, Pro from $25/month, and Team from $599/month, and TigerBeetle as Apache 2.0. Neither is a system of record for live customer cash.

## Consequences

- Schema in [../architecture/database-schema.md](../architecture/database-schema.md) assumes PostgreSQL.
- The simulated ledger is not the live books of the broker.
- No database vendor is purchased by this ADR.

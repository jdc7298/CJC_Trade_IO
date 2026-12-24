# ADR 0009: Ledger and data stores

- Status: Proposed
- Date: 2026-12-24

## Context

The approved direction lists PostgreSQL or TigerBeetle for the ledger, and Supabase/PostgreSQL for the app database. Live customer cash will sit at the broker, not in a company pool.

## Proposal

Use PostgreSQL for application data. Implement the simulated ledger in PostgreSQL with balanced postings unless evaluation shows TigerBeetle is needed for correctness or scale. Revisit before any high-volume live posting design.

Supabase is a proposed hosting and auth-adjacent platform for PostgreSQL, not a decided vendor.

## Consequences

- Schema in [../architecture/database-schema.md](../architecture/database-schema.md) assumes PostgreSQL.
- The simulated ledger is not the live books of the broker.
- No database vendor is purchased by this ADR.

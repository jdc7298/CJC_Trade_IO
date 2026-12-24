# ADR 0002: Simulated first; live brokerage, deposits, and execution gated

- Status: Decided
- Date: 2026-12-24

## Context

The company must not accept real deposits, execute live trades, or deploy production financial services without Chris's explicit approval. Daily participation should be built first in a clearly labeled simulated environment.

## Decision

Initially use simulated accounts and paper trading. Live brokerage connectivity, real deposits and withdrawals, and live execution stay disabled until legal, brokerage, regulatory, security, commercial, and technical requirements are met.

Simulated balances are clearly labeled. Simulated results are never credited to a real account.

## Consequences

- Feature flags for live paths default to off in every environment.
- MVP acceptance is based on paper and mock or licensed development data.
- Staff and customer workflows can be built and tested without real money movement.

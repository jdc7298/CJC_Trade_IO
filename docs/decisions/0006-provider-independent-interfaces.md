# ADR 0006: Provider-independent brokerage, market data, and AI interfaces

- Status: Decided
- Date: 2026-12-24

## Context

Brokerage, market data, and model vendors are still under evaluation. The company should be able to change a vendor without rewriting ledger, risk, or customer authorization.

## Decision

Brokerage, market data, and AI access go through provider-independent interfaces. Vendor SDKs stay inside adapters.

## Consequences

- Application APIs expose company resources, not a single vendor's payload as the public contract.
- Official vendor behavior is implemented only after research and approval.
- Tests can use mock adapters while live vendors remain gated.

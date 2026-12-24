# ADR 0001: Non-custodial individual brokerage accounts

- Status: Decided
- Date: 2026-12-24

## Context

The approved direction requires a legitimate company that does not hold, pool, or custody customer investment funds. Historical practice of the previous organization used platform balances that could not be independently checked. That practice is not this company's model.

## Decision

Use brokerage-as-a-service / embedded investing. Customers have individual brokerage accounts at a regulated institution. The broker handles custody, clearing, settlement, and authorized money movement. Customers own their funds.

Company operating funds, subscription revenue, and customer investment funds stay separate.

Displayed live balances must reconcile to brokerage records.

## Consequences

- The application is not a customer wallet for investment funds.
- Daily participation is authorized use of funds inside the customer's own brokerage account.
- Live account opening and funding stay gated until a provider is selected and approvals exist.
- Provider selection remains proposed; see [0008](0008-proposed-brokerage-evaluation.md).

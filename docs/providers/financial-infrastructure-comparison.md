# Financial infrastructure comparison

Status: **pending official research**.

The official comparison file `financial-infrastructure-comparison.md` was not present when this documentation set was written. This document lists systems the approved direction says to evaluate. It does not state pricing, eligibility, or API behavior.

Determine what the brokerage partner already includes so infrastructure is not duplicated. That determination is also pending official brokerage research.

## Candidates to evaluate, not purchase

| Function | Candidates from approved direction | Notes |
|---|---|---|
| Bank connectivity | Plaid | For connecting a customer bank if the funding design needs it |
| Deposits and withdrawals | Brokerage ACH | Broker-handled authorized money movement; live path gated |
| Identity | Brokerage KYC or Persona | Prefer not to duplicate broker KYC if the partner already performs it |
| AML | Brokerage compliance or Alloy | Same duplication rule |
| Billing | Stripe, subject to approval | Subscription revenue only; not customer investment deposits |
| Operating bank | Mercury or similar | Company operating funds |
| Accounting | QuickBooks Online | Company books, separate from customer brokerage records |
| Reconciliation | Internal or Modern Treasury | Displayed balances must reconcile to brokerage records |
| Ledger | PostgreSQL or TigerBeetle | Simulated ledger first; live cash remains at the broker |
| App database | Supabase/PostgreSQL | Application data |
| Cloud | AWS or alternative | No paid infrastructure without approval |

## Evaluation criteria

For each candidate, official research should cover:

- Whether the company is eligible
- What the brokerage partner already provides
- Security and compliance fit
- Data residency and privacy
- Pricing
- Operational complexity
- Failure modes that could affect balances, withdrawals, or subscriptions
- Ability to run fully simulated while live flags stay off

## Separation rules

- Subscription billing never credits a brokerage or simulated trading balance as if it were a deposit of investment funds, except in a clearly labeled paper flow that is not real money.
- Company operating accounts never receive customer investment deposits.
- Reconciliation compares customer-visible figures to the source of truth for that environment: paper ledger in simulation, brokerage records when live.

## Unknown until cited

Pricing, startup eligibility, supported countries, webhook semantics, KYC data retention, ACH timing, and whether Stripe or any other vendor will accept this business are unknown in this document.

## Next update

When the official financial-infrastructure comparison exists, cite it and replace unknown items with sourced findings.

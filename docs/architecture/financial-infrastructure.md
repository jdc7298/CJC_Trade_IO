# Financial infrastructure

## Custody model

**Decided:** the company does not hold, pool, or custody customer investment funds. Customers have individual brokerage accounts at a regulated institution. The broker handles custody, clearing, settlement, and authorized money movement.

Preferred brokerage provider to evaluate: Alpaca Broker API. Alternatives: DriveWealth, Interactive Brokers, Apex Fintech Solutions, Tradier, and other suitable providers. Selection is **proposed**. Official brokerage research dated 2026-12-24 is cited in [../providers/brokerage-comparison.md](../providers/brokerage-comparison.md). No provider is selected.

## Systems to evaluate, not purchase

| Function | Candidate | Status |
|---|---|---|
| Brokerage | Alpaca Broker API and named alternatives | Cited evaluation; not selected |
| Bank connectivity | Plaid | Pending official research |
| Deposits and withdrawals | Brokerage ACH | Live gated; partner capability pending research |
| Identity | Brokerage KYC or Persona | Pending official research |
| AML | Brokerage compliance or Alloy | Pending official research |
| Billing | Stripe, subject to approval | Pending official research |
| Operating bank | Mercury or similar | Pending official research |
| Accounting | QuickBooks Online | Pending official research |
| Reconciliation | Internal or Modern Treasury | Pending official research |
| Ledger | PostgreSQL or TigerBeetle | Proposed |
| App database | Supabase/PostgreSQL | Proposed |
| Market data | Massive and other licensed providers | Cited evaluation; not selected |

Do not duplicate infrastructure the brokerage partner already includes. For Alpaca Broker API, official docs describe trading-app KYC, ACH via Plaid processor tokens, statements, confirms, and tax documents. Fully disclosed partners still maintain CIP/KYC/AML. Other vendors' inclusions are summarized in the brokerage comparison. Non-brokerage vendor facts remain pending official research.

## What the company system does

- Authenticate customers and staff
- Record consents and authorization
- Show balances and activity
- Run simulated accounts and paper trading
- Reconcile displayed figures to the source of truth
- Keep audit records
- Later, send authorized instructions to the broker through the adapter

## What the company system does not do

- Hold customer investment cash
- Credit manual bonuses as trading profit
- Mix subscription charges into brokerage cash
- Block withdrawals because a customer did not recruit or pay an extra release fee
- Treat simulated balances as real

## Environments of money

| Environment | Cash representation | Source of truth |
|---|---|---|
| Simulated | Paper ledger balances, labeled simulated | Internal paper ledger |
| Live, later | Brokerage cash and positions | Brokerage records |

Company subscription revenue and operating cash are a third set of books, kept in billing and accounting systems after those vendors are approved.

## Current operating rule

No purchase of these services, no real deposits, and no live brokerage connection without Chris's explicit approval.

Related: [account-lifecycle.md](account-lifecycle.md), [money-movement.md](money-movement.md), [reconciliation.md](reconciliation.md).

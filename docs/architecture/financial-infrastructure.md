# Financial infrastructure

## Custody model

**Decided:** the company does not hold, pool, or custody customer investment funds. Customers have individual brokerage accounts at a regulated institution. The broker handles custody, clearing, settlement, and authorized money movement.

Preferred brokerage provider to evaluate: Alpaca Broker API. Alternatives: DriveWealth, Interactive Brokers, Apex Fintech Solutions, Tradier, and other suitable providers. Selection is **proposed**. Official brokerage research dated 2026-12-24 is cited in [../providers/brokerage-comparison.md](../providers/brokerage-comparison.md). No provider is selected.

## Systems to evaluate, not purchase

Official financial-infrastructure research dated 2026-12-24 is cited in [../providers/financial-infrastructure-comparison.md](../providers/financial-infrastructure-comparison.md). Recommendations below are evaluation order, not a purchase.

| Function | Candidate | Status |
|---|---|---|
| Brokerage | Alpaca Broker API and named alternatives | Cited evaluation; not selected |
| Bank connectivity | Plaid | Cited evaluation; bank-link UI may still be needed when the broker moves money |
| Deposits and withdrawals | Brokerage ACH | Live gated; Alpaca and DriveWealth document Plaid processor tokens |
| Identity | Brokerage KYC or Persona | Prefer broker KYC when the selected model includes it; Persona waits otherwise |
| AML | Brokerage compliance or Alloy | Prefer broker compliance when it covers introduced accounts; Alloy waits otherwise |
| Billing | Stripe, subject to approval | Cited published pricing; subscription revenue only |
| Operating bank | Mercury or similar | Cited evaluation; company operating funds only |
| Accounting | QuickBooks Online | Cited evaluation; company books only |
| Reconciliation | Internal or Modern Treasury | Internal reconciliation first; Modern Treasury dollar pricing not published |
| Ledger | PostgreSQL or TigerBeetle | Proposed; TigerBeetle is Apache 2.0 and is not a custodian |
| App database | Supabase/PostgreSQL | Proposed; published Supabase tiers cited; not selected |
| Market data | Massive and other licensed providers | Cited evaluation; not selected |

Do not duplicate infrastructure the brokerage partner already includes. If the first brokerage evaluation uses a trading-app or fully disclosed model in which the broker runs KYC, generates statements, and executes ACH, the company should not also stand up a second KYC vendor, ACH processor, or statement generator for the same brokerage accounts unless legal or the broker requires it.

Plaid Auth retrieves account and routing numbers and must be used with a payment processor or partner to move money. Customer investment deposits should use brokerage ACH, not Plaid Transfer into a company account.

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
- Custody customer funds in Stripe, Mercury, Modern Treasury, Plaid Transfer, or the company database

## Environments of money

| Environment | Cash representation | Source of truth |
|---|---|---|
| Simulated | Paper ledger balances, labeled simulated | Internal paper ledger |
| Live, later | Brokerage cash and positions | Brokerage records |

Company subscription revenue and operating cash are a third set of books, kept in billing and accounting systems after those vendors are approved.

## Current operating rule

No purchase of these services, no real deposits, and no live brokerage connection without Chris's explicit approval.

Related: [account-lifecycle.md](account-lifecycle.md), [money-movement.md](money-movement.md), [reconciliation.md](reconciliation.md).

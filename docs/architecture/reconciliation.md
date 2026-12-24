# Reconciliation

## Purpose

Displayed balances must reconcile to brokerage records. Simulated balances must be clearly labeled and reconcile to the paper ledger.

Reconciliation is how the company detects drift, missing fills, duplicate posts, and any figure that cannot be independently checked.

## Sources of truth

| Display | Source of truth | Label |
|---|---|---|
| Simulated cash, positions, P&L | Paper ledger and paper fills | Simulated |
| Live cash, positions, P&L | Brokerage records | Live, only after gates open |
| Subscription status | Billing provider, when enabled | Company billing |
| Company operating cash | Operating bank and accounting | Company books |

The application cache is never the source of truth for live brokerage figures.

## What is reconciled

- Cash balance
- Positions and quantities
- Open orders
- Fills and prices
- Deposits, withdrawals, and transfers
- Fees, when the source reports them
- Realized and unrealized P&L inputs: quantity, cost, and marks from recorded prices

Unrealized P&L uses recorded marks from the market-data adapter. If marks are missing, unrealized P&L is unavailable.

## Cadence

- Paper: after each posting batch and at end of session
- Live, later: after broker activity events and at least at end of day
- On demand: staff command center and before any customer statement generation

Exact live cadence can change after broker research. The requirement is that customer-visible live balances are not shown as verified when reconciliation is stale or broken.

## Break handling

1. Reconciliation run compares internal display records to the source of truth.
2. Differences write `reconciliation_breaks`.
3. Affected customer figures are marked unverified or hidden behind the last verified snapshot, according to a display rule that still needs product confirmation. The default for this design is: show the last verified figure, label it with as-of time, and do not invent a plug number.
4. Staff investigate. Clearing a break requires a reason and audit.
5. No staff action may "fix" a break by typing a new customer balance that the source of truth does not support.

## Simulated versus live

- A paper reconciliation never writes to a brokerage link.
- A live reconciliation never treats paper profit as a broker cash change.
- Demo or paper profit is never credited to a real account.

## Tooling

Internal reconciliation is sufficient for the simulated MVP. Modern Treasury is a candidate to evaluate later for company operating payments. Official research dated 2026-12-24 marks Modern Treasury dollar pricing as not published. Modern Treasury must not hold or move customer investment funds.

## Customer statements

When statements exist, they are generated from reconciled records. Live statements and tax documents are expected from the broker when the partner provides them. Whether the company also produces a supplemental activity report is unresolved and needs legal review.

## Audit

Each run stores as-of time, source, break count, and operator actions. Reconciliation configuration changes are audited.

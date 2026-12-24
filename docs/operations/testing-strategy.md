# Testing strategy

## Goals

Prove that the simulated product is correct, isolated, labeled, and unable to take live financial action. Prove that risk and authorization cannot be bypassed by clients, staff mistakes, or model output.

## Layers

| Layer | What it covers |
|---|---|
| Unit | Ledger balancing, P&L math, sizing, indicator calculations, flag defaults |
| Contract | Brokerage, market-data, and AI adapters against mocks |
| API | Authn, RBAC, ownership isolation, idempotency, gated live routes |
| Integration | Paper deposit to allocation to opt-in to paper fill to reconciliation |
| End to end | Customer and staff flows on web once the UI exists |
| Security | Session, MFA, injection, secret scanning |
| Data | Migration apply and rollback on empty and seeded databases |
| Resilience | Kill switch, missing market data, adapter timeout |

## Financial safety tests

These tests are mandatory before a simulated MVP is called acceptable:

- Every ledger transaction balances
- Simulated deposit and withdrawal change only paper balances
- Paper profit cannot post to a live account link
- Live transfer and live order routes refuse while flags are off
- Duplicate client order id does not create a second order
- Order validation rejects unknown instruments, bad quantity, and insufficient simulated cash
- Exposure and daily-loss limits block new risk
- Kill switch blocks new risk-taking actions
- Reconciliation detects an injected mismatch and does not invent a plug balance
- Customer A cannot read customer B's account
- Staff without permission cannot clear a break or grant a role
- AI route cannot call withdrawal or order tools
- Assistant numeric claims that are not in retrieved records are rejected or stripped
- Missing quotes render unavailable
- Performance views label backtest, paper, and live separately

## Strategy validation tests

Backtests used for paper eligibility must show that look-ahead and survivorship checks ran, and that costs and slippage assumptions are recorded. A strategy without those artifacts cannot become paper-eligible.

## Test data

- Mock instruments and bars labeled mock
- No production customer data
- No live vendor credentials in CI
- Fixtures must not include previous-organization branding or return claims

## Environments

CI currently runs on every pull request and on pushes to `main`. After `develop` exists, CI also runs on pushes to `develop`:

- `api-tests`: API unit, auth, role, market-data, intelligence, simulated-balance, paper-finance, and staff tests
- `web-lint`: Next.js lint and TypeScript check

A pull request is not ready while either check is failing. Staging, once it exists, repeats integration and end-to-end tests before a release candidate.

See [collaboration.md](collaboration.md) for review and required-check rules.

## What is not tested as success

A passing test suite is not evidence of future trading profit. Paper fills in tests use recorded assumptions, not promised returns.

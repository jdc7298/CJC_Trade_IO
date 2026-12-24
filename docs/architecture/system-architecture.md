# System architecture

## Status

This is the initial target architecture for documentation and later incremental implementation. Stack items listed as **proposed** are evaluation candidates, not purchased or selected vendors.

Live brokerage connectivity, real deposits, and live execution are **gated**. Until those gates open, the running system uses mock data, licensed development data when available, sandboxes if later approved, and simulated trading.

The local simulated build still runs FastAPI from `apps/api`. A published tester URL hosts the same simulated API inside the Next.js app and uses platform Postgres. That hosting change is proposed in [../decisions/0012-hosted-tester-api.md](../decisions/0012-hosted-tester-api.md). It does not enable live trading or production financial services.

## Context

```text
Customer web / later mobile
        |
        v
API and application services  ----  Staff command center
        |                                  |
        +-- Identity and access            +-- Strategy approval, risk, audit
        +-- Accounts and entitlements
        +-- Simulated ledger and paper trading
        +-- Intelligence engine (LLM + deterministic)
        +-- Market data adapter (provider-independent)
        +-- Brokerage adapter (provider-independent, live gated)
        |
        v
PostgreSQL application data (proposed: Supabase/PostgreSQL)
        |
        +-- Audit log
        +-- Simulated balances, allocations, paper orders
        +-- Later: references to broker account ids, never a custody ledger of pooled funds
```

External regulated parties, when later connected:

- Brokerage partner: custody, clearing, settlement, KYC/AML as contracted, authorized money movement
- Market data provider: licensed quotes and history
- Bank connectivity provider: account linking if required by the funding design
- Billing provider: subscription charges only

The company application is not the system of record for live customer cash once a broker is connected. Displayed live balances reconcile to brokerage records.

## Architectural decisions already made

See [../decisions/README.md](../decisions/README.md).

- Non-custodial individual brokerage accounts
- Simulated first; live gated
- Deterministic risk and authorization sit above AI
- Initial markets: U.S. stocks and ETFs
- Subscription and tool revenue
- Provider-independent brokerage, market data, and AI interfaces

## Proposed logical services

These service boundaries are the intended design. They may start as modules in fewer deployable units. Avoid unnecessary infrastructure early.

| Service | Responsibility |
|---|---|
| Web app | Customer experience |
| Mobile app | Later customer experience; **proposed** React Native and Expo |
| API | Authenticated application API |
| Identity and access | Sessions, MFA, RBAC, data isolation |
| Account service | Customer profile, consents, feature entitlements, paper account |
| Brokerage adapter | Provider-independent account, balance, position, transfer, and order operations; live methods gated |
| Market data adapter | Provider-independent quotes, bars, reference data |
| Paper trading and simulated ledger | Simulated deposits, withdrawals, allocations, fills, P&L |
| Strategy service | Strategy library, versions, validation artifacts, eligibility |
| Participation service | Daily opt-in, allocation, risk settings, cancellation |
| Order and risk engine | Validation, exposure, daily-loss limits, duplicate prevention, kill switch |
| Intelligence engine | Research agents and deterministic calculators |
| Reconciliation | Compare internal display records to broker or paper source of truth |
| Command center | Staff workflows |
| Audit | Tamper-evident authorization and activity records |
| Notification | Alerts and customer messages |
| Billing adapter | Subscriptions; **proposed** Stripe; gated |

## Proposed stack (evaluate, do not purchase)

| Area | Proposed candidate | Status |
|---|---|---|
| Web | Next.js and TypeScript | Proposed |
| Mobile | React Native and Expo | Proposed |
| Intelligence / services | Python and FastAPI | Proposed |
| App database | PostgreSQL and Supabase | Proposed |
| Cache / ephemeral | Redis | Proposed |
| Realtime | WebSockets | Proposed |
| Trading engine | QuantConnect LEAN | Proposed |
| Brokerage | Alpaca Broker API preferred to evaluate; alternatives DriveWealth, Interactive Brokers, Apex Fintech Solutions, Tradier, others | Proposed evaluation; official comparison cited; not selected |
| Market data | Massive and other licensed providers | Proposed evaluation; official comparison cited; not selected |
| Charts | TradingView Lightweight Charts | Proposed; Apache 2.0 with attribution required; not selected |
| Billing | Stripe | Proposed, subject to approval |
| Source control | GitHub | Proposed; repository already exists on GitHub |
| Packaging | Docker | Proposed |
| CI | GitHub Actions | In use for `api-tests` and `web-lint` |
| Cloud | AWS or alternative | Proposed |
| Errors | Sentry | Proposed |
| Bank connectivity | Plaid | Proposed evaluation |
| Identity | Brokerage KYC or Persona | Proposed evaluation |
| AML | Brokerage compliance or Alloy | Proposed evaluation |
| Operating bank | Mercury or similar | Proposed evaluation |
| Accounting | QuickBooks Online | Proposed evaluation |
| Reconciliation tooling | Internal or Modern Treasury | Proposed evaluation |
| Ledger | PostgreSQL or TigerBeetle | Proposed evaluation |

Licensing, cost, security, scalability, reliability, complexity, and longevity must be evaluated before selection. Official provider research dated 2026-12-24 is cited in the provider comparisons. Unpublished prices stay unknown. No vendor is selected.

## Environments

| Environment | Purpose | Money and execution |
|---|---|---|
| Local | Development with mock data | Simulated only |
| Development | Shared integration | Simulated only |
| Staging | Release candidate | Simulated only; live flags off |
| Production | Later customer service | Live flags remain off until approval |

Paper, backtest, and any future live results use separate records and labels.

## Data stores

- Application database: customers, roles, consents, strategies, paper accounts, allocations, audit pointers. **Proposed** PostgreSQL.
- Simulated ledger: double-entry or equivalent balanced postings for paper cash and positions. Technology **proposed**: PostgreSQL first unless evaluation shows a need for TigerBeetle.
- Object storage: research artifacts, statements copies, exports. Provider **proposed** with cloud choice.
- Secrets: managed secret store, never in source or chat.

The application database is not a substitute for brokerage books and records.

## Trust boundaries

1. Browser or mobile client is untrusted.
2. Staff UI is authenticated and authorized, still untrusted for fund movement.
3. AI model output is untrusted.
4. News, social, and uploaded documents are untrusted.
5. Broker and market-data providers are external systems of record or licensed sources; adapters validate and record what was received.
6. Live execution and live transfers require feature flags, authorization records, and deterministic risk checks.

## Cross-cutting controls

- MFA and RBAC
- Per-customer data isolation
- Encryption in transit and at rest
- Idempotency keys on money and order requests
- Regulatory feature flags defaulting live paths off
- Kill switch that blocks new risk-taking actions
- Audit of authorization, approval, and configuration changes

## What this architecture deliberately does not do

- Pool customer funds
- Treat simulated profit as real profit
- Let an LLM place orders or change balances
- Duplicate brokerage functions the partner already provides, once that partner is selected and researched
- Implement later asset classes now

## Related documents

- [repository-structure.md](repository-structure.md)
- [database-schema.md](database-schema.md)
- [api-architecture.md](api-architecture.md)
- [ai-intelligence-engine.md](ai-intelligence-engine.md)
- [financial-infrastructure.md](financial-infrastructure.md)
- [security-architecture.md](security-architecture.md)

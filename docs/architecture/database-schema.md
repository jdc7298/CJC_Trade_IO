# Database schema and ER model

## Status

Logical schema for the application database. Physical types assume PostgreSQL, which the local simulated build already uses. This document is not itself a migration and not a live brokerage books-and-records system.

The local FastAPI process currently creates tables with SQLAlchemy `create_all`. The hosted Next.js tester app applies additive SQL in `apps/web/migrations/`. Repo-level versioned migrations remain planned in `db/migrations/`. Standards are in [../operations/collaboration.md](../operations/collaboration.md).

Live cash, positions, and transfers, when they exist, are sourced from the brokerage partner. The application stores references, cached displays, authorization records, and reconciliation results. Simulated cash and positions live in the paper ledger and are labeled simulated.

## Design rules

- Every customer-owned row carries `customer_id` and is isolated by access policy.
- Money amounts use integer minor units or a decimal type with explicit currency. Do not use binary floating point for cash.
- Simulated and live records never share a balance row.
- Paper results are never posted to a live account.
- Audit events are append-only.
- Soft operational flags cannot hide a required reconciliation break.

## ER model

```text
users 1---1 customers
users 1---* user_roles *---1 roles
customers 1---* consents
customers 1---* paper_accounts
customers 1---* brokerage_account_links          [live gated]
paper_accounts 1---* ledger_accounts
ledger_accounts 1---* ledger_entries *---1 ledger_transactions
paper_accounts 1---* paper_orders
paper_accounts 1---* positions_snapshot
customers 1---* strategy_allocations *---1 strategy_versions *---1 strategies
strategy_allocations 1---* participation_days
participation_days 1---* participation_orders
strategies 1---* strategy_validations
customers 1---* watchlists
customers 1---* journal_entries
customers 1---* support_tickets
brokerage_account_links 1---* transfer_requests [live gated]
brokerage_account_links 1---* reconciliation_runs
users 1---* audit_events
feature_flags (global and environment)
```

Staff users are `users` with staff roles. Staff do not receive a customer brokerage credential.

## Core tables

### Identity and access

**users**
- `id`, `email`, `status`, `mfa_enabled`, `created_at`, `updated_at`
- Authentication secrets are stored by the identity system, not as plaintext

**roles**
- `id`, `name` (`customer`, `staff_operator`, `staff_risk`, `staff_compliance`, `admin`)

**user_roles**
- `user_id`, `role_id`, `granted_by`, `granted_at`

**customers**
- `id`, `user_id`, `legal_name` (nullable until KYC design is approved), `status`, `created_at`

**consents**
- `id`, `customer_id`, `consent_type`, `document_version`, `accepted_at`, `ip_or_device_ref`

### Paper accounts and simulated ledger

**paper_accounts**
- `id`, `customer_id`, `label` (must indicate simulated), `base_currency`, `status`, `created_at`

**ledger_accounts**
- `id`, `paper_account_id`, `code` (cash, position, fees, equity), `currency_or_instrument`

**ledger_transactions**
- `id`, `paper_account_id`, `kind` (simulated_deposit, simulated_withdrawal, allocation, fill, fee, adjustment)
- `idempotency_key`, `occurred_at`, `recorded_at`
- Adjustments require staff reason and audit; they cannot be labeled as trading profit

**ledger_entries**
- `id`, `transaction_id`, `ledger_account_id`, `amount`, `direction`
- Each transaction balances to zero

**paper_orders**
- `id`, `paper_account_id`, `client_order_id`, `instrument_id`, `side`, `quantity`, `order_type`, `limit_price`, `status`, `submitted_at`
- Unique (`paper_account_id`, `client_order_id`) for duplicate prevention

**paper_fills**
- `id`, `paper_order_id`, `quantity`, `price`, `filled_at`, `liquidity_assumption`

**positions_snapshot**
- `id`, `paper_account_id`, `instrument_id`, `quantity`, `avg_price`, `as_of`
- Derived from fills; rebuildable

### Instruments and market data cache

**instruments**
- `id`, `symbol`, `asset_class` (`us_equity`, `us_etf`; later classes unused), `status`

**market_bars** (optional cache)
- `instrument_id`, `timeframe`, `ts`, `open`, `high`, `low`, `close`, `volume`, `source`, `is_mock`

Mock rows set `is_mock = true`.

### Strategies and participation

**strategies**
- `id`, `name`, `status` (`draft`, `in_validation`, `paper_eligible`, `retired`)
- Live eligibility is a separate gated flag, default false

**strategy_versions**
- `id`, `strategy_id`, `version`, `rules_ref`, `created_at`

**strategy_validations**
- `id`, `strategy_version_id`, `kind` (`backtest`, `walk_forward`, `paper`)
- Metrics stored as structured data; results never copied onto a live performance claim without labeling

**strategy_allocations**
- `id`, `customer_id`, `paper_account_id`, `strategy_version_id`, `max_capital`, `risk_limits`, `status`

**participation_days**
- `id`, `allocation_id`, `session_date`, `opted_in`, `authorized_amount`, `cancelled_at`
- Unique (`allocation_id`, `session_date`)

### Brokerage references (gated)

**brokerage_account_links**
- `id`, `customer_id`, `provider`, `provider_account_id`, `status`, `linked_at`
- No live rows until brokerage connection is approved

**transfer_requests**
- `id`, `brokerage_account_link_id`, `direction`, `amount`, `status`, `idempotency_key`
- Live inserts gated

**reconciliation_runs**
- `id`, `scope` (`paper` or `brokerage`), `as_of`, `status`, `break_count`

**reconciliation_breaks**
- `id`, `run_id`, `field`, `internal_value`, `source_value`, `status`

### Intelligence, community, billing

**research_artifacts**
- `id`, `author_type` (`staff`, `model`, `deterministic`), `model_provider`, `prompt_hash`, `content_ref`, `created_at`
- Model output is stored as untrusted content

**subscriptions**
- `id`, `customer_id`, `plan_code`, `status`, `provider_ref`
- Billing provider **proposed**; live charges gated

**invite_codes**
- Optional community invites. No column may grant trading access, change withdrawal rights, or alter balances.

### Audit and control

**audit_events**
- `id`, `actor_user_id`, `actor_type`, `action`, `entity_type`, `entity_id`, `payload_hash`, `prev_hash`, `created_at`
- Hash chain or equivalent tamper evidence

**feature_flags**
- `key`, `enabled`, `environment`
- Required keys include `live_brokerage`, `live_deposits`, `live_withdrawals`, `live_execution`, `live_automation`. All default false.

**kill_switches**
- `key`, `engaged`, `engaged_by`, `engaged_at`, `reason`

## ER notes

- A customer may have one paper account in the MVP and later one or more brokerage account links.
- Allocations point at a strategy version so a later rule change does not rewrite history.
- Participation is per session date and can be cancelled before the disclosed cutoff, once that cutoff is approved.
- Reconciliation is a first-class record, not a log line.

## Out of schema for now

- Crypto wallets
- Pooled omnibus customer cash
- Recruitment trees or downline pay
- Performance-fee invoices
- Live order tables, until the live execution gate opens

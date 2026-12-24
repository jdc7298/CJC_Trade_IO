-- Simulated tester schema. Matches the local SQLAlchemy models.
-- Additive only. No live brokerage tables.

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(320) NOT NULL UNIQUE,
  display_name varchar(120) NOT NULL,
  password_hash varchar(255) NOT NULL,
  role varchar(32) NOT NULL DEFAULT 'customer',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_users_email ON users (email);
CREATE INDEX IF NOT EXISTS ix_users_role ON users (role);

CREATE TABLE IF NOT EXISTS simulated_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users (id),
  cash_usd numeric(18, 2) NOT NULL DEFAULT 100000.00,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_simulated_accounts_user_id ON simulated_accounts (user_id);

CREATE TABLE IF NOT EXISTS audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid,
  action varchar(80) NOT NULL,
  detail text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_audit_events_action ON audit_events (action);

CREATE TABLE IF NOT EXISTS instruments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol varchar(16) NOT NULL UNIQUE,
  name varchar(120) NOT NULL,
  asset_class varchar(32) NOT NULL,
  status varchar(32) NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_instruments_symbol ON instruments (symbol);
CREATE INDEX IF NOT EXISTS ix_instruments_asset_class ON instruments (asset_class);

CREATE TABLE IF NOT EXISTS research_artifacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_type varchar(32) NOT NULL DEFAULT 'deterministic',
  model_provider varchar(64) NOT NULL DEFAULT 'none',
  symbol varchar(16),
  content text NOT NULL,
  grounded boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS market_bars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  instrument_id uuid NOT NULL REFERENCES instruments (id),
  timeframe varchar(16) NOT NULL DEFAULT '1d',
  session_date date NOT NULL,
  open numeric(18, 6) NOT NULL,
  high numeric(18, 6) NOT NULL,
  low numeric(18, 6) NOT NULL,
  close numeric(18, 6) NOT NULL,
  volume integer NOT NULL,
  source varchar(64) NOT NULL DEFAULT 'synthetic',
  is_mock boolean NOT NULL DEFAULT true,
  label varchar(160) NOT NULL DEFAULT 'SYNTHETIC — not live market data',
  CONSTRAINT uq_bar_session UNIQUE (instrument_id, timeframe, session_date)
);
CREATE INDEX IF NOT EXISTS ix_market_bars_instrument_id ON market_bars (instrument_id);
CREATE INDEX IF NOT EXISTS ix_market_bars_session_date ON market_bars (session_date);

CREATE TABLE IF NOT EXISTS paper_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users (id),
  label varchar(160) NOT NULL DEFAULT 'SIMULATED PAPER ACCOUNT',
  base_currency varchar(8) NOT NULL DEFAULT 'USD',
  status varchar(32) NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_paper_accounts_user_id ON paper_accounts (user_id);

CREATE TABLE IF NOT EXISTS ledger_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  paper_account_id uuid NOT NULL REFERENCES paper_accounts (id),
  code varchar(64) NOT NULL,
  currency_or_instrument varchar(32) NOT NULL DEFAULT 'USD',
  CONSTRAINT uq_ledger_account_code UNIQUE (paper_account_id, code)
);
CREATE INDEX IF NOT EXISTS ix_ledger_accounts_paper_account_id ON ledger_accounts (paper_account_id);

CREATE TABLE IF NOT EXISTS ledger_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  paper_account_id uuid NOT NULL REFERENCES paper_accounts (id),
  kind varchar(40) NOT NULL,
  idempotency_key varchar(80) NOT NULL,
  memo text NOT NULL DEFAULT '',
  occurred_at timestamptz NOT NULL DEFAULT now(),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_ledger_idempotency UNIQUE (paper_account_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS ix_ledger_transactions_paper_account_id ON ledger_transactions (paper_account_id);
CREATE INDEX IF NOT EXISTS ix_ledger_transactions_kind ON ledger_transactions (kind);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id uuid NOT NULL REFERENCES ledger_transactions (id),
  ledger_account_id uuid NOT NULL REFERENCES ledger_accounts (id),
  amount numeric(18, 2) NOT NULL,
  direction varchar(8) NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_ledger_entries_transaction_id ON ledger_entries (transaction_id);
CREATE INDEX IF NOT EXISTS ix_ledger_entries_ledger_account_id ON ledger_entries (ledger_account_id);

CREATE TABLE IF NOT EXISTS paper_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  paper_account_id uuid NOT NULL REFERENCES paper_accounts (id),
  client_order_id varchar(80) NOT NULL,
  symbol varchar(16) NOT NULL,
  side varchar(8) NOT NULL,
  quantity numeric(18, 4) NOT NULL,
  order_type varchar(16) NOT NULL DEFAULT 'market',
  status varchar(16) NOT NULL DEFAULT 'filled',
  submitted_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_paper_client_order UNIQUE (paper_account_id, client_order_id)
);
CREATE INDEX IF NOT EXISTS ix_paper_orders_paper_account_id ON paper_orders (paper_account_id);
CREATE INDEX IF NOT EXISTS ix_paper_orders_symbol ON paper_orders (symbol);

CREATE TABLE IF NOT EXISTS paper_fills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  paper_order_id uuid NOT NULL REFERENCES paper_orders (id),
  quantity numeric(18, 4) NOT NULL,
  price numeric(18, 6) NOT NULL,
  filled_at timestamptz NOT NULL DEFAULT now(),
  liquidity_assumption varchar(80) NOT NULL DEFAULT 'synthetic_last_close',
  label varchar(160) NOT NULL DEFAULT 'SIMULATED FILL — not a live execution'
);
CREATE INDEX IF NOT EXISTS ix_paper_fills_paper_order_id ON paper_fills (paper_order_id);

CREATE TABLE IF NOT EXISTS strategies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(120) NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  status varchar(32) NOT NULL DEFAULT 'draft',
  live_eligible boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_strategies_status ON strategies (status);

CREATE TABLE IF NOT EXISTS strategy_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id uuid NOT NULL REFERENCES strategies (id),
  version integer NOT NULL DEFAULT 1,
  rules_ref text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_strategy_version UNIQUE (strategy_id, version)
);
CREATE INDEX IF NOT EXISTS ix_strategy_versions_strategy_id ON strategy_versions (strategy_id);

CREATE TABLE IF NOT EXISTS strategy_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id),
  paper_account_id uuid NOT NULL REFERENCES paper_accounts (id),
  strategy_version_id uuid NOT NULL REFERENCES strategy_versions (id),
  max_capital numeric(18, 2) NOT NULL,
  risk_limit_fraction numeric(8, 4) NOT NULL DEFAULT 0.01,
  status varchar(32) NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_strategy_allocations_user_id ON strategy_allocations (user_id);
CREATE INDEX IF NOT EXISTS ix_strategy_allocations_paper_account_id ON strategy_allocations (paper_account_id);
CREATE INDEX IF NOT EXISTS ix_strategy_allocations_strategy_version_id ON strategy_allocations (strategy_version_id);

CREATE TABLE IF NOT EXISTS participation_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  allocation_id uuid NOT NULL REFERENCES strategy_allocations (id),
  session_date date NOT NULL,
  opted_in boolean NOT NULL DEFAULT true,
  authorized_amount numeric(18, 2) NOT NULL,
  cancelled_at timestamptz,
  CONSTRAINT uq_participation_day UNIQUE (allocation_id, session_date)
);
CREATE INDEX IF NOT EXISTS ix_participation_days_allocation_id ON participation_days (allocation_id);
CREATE INDEX IF NOT EXISTS ix_participation_days_session_date ON participation_days (session_date);

CREATE TABLE IF NOT EXISTS reconciliation_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  paper_account_id uuid NOT NULL REFERENCES paper_accounts (id),
  scope varchar(16) NOT NULL DEFAULT 'paper',
  status varchar(16) NOT NULL DEFAULT 'matched',
  break_count integer NOT NULL DEFAULT 0,
  as_of timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_reconciliation_runs_paper_account_id ON reconciliation_runs (paper_account_id);

CREATE TABLE IF NOT EXISTS reconciliation_breaks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES reconciliation_runs (id),
  field varchar(64) NOT NULL,
  internal_value varchar(80) NOT NULL,
  source_value varchar(80) NOT NULL,
  status varchar(16) NOT NULL DEFAULT 'open'
);
CREATE INDEX IF NOT EXISTS ix_reconciliation_breaks_run_id ON reconciliation_breaks (run_id);

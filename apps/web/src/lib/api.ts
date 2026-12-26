export type Role = "customer" | "admin";

export type UserPublic = {
  id: string;
  email: string;
  display_name: string;
  role: Role;
  is_active: boolean;
  permissions: string[];
  created_at: string;
};

export type AccountBalance = {
  source: "simulated" | "unavailable" | "brokerage";
  label: string;
  is_brokerage_balance: boolean;
  cash_usd: string | null;
  currency: string;
  account_kind: string;
};

export type AccountOverview = {
  user_id: string;
  brokerage_connected: boolean;
  live_trading_enabled: boolean;
  balance: AccountBalance;
};

export type ProviderStatus = {
  name: string;
  mode: string;
  connected: boolean;
  live: boolean;
  label: string;
  detail: string;
};

export type MarketQuote = {
  source: string;
  label: string;
  is_live_market_data: boolean;
  symbol: string;
  last: string | null;
  as_of?: string | null;
  is_mock?: boolean;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/backend${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (typeof body.detail === "string") {
        detail = body.detail;
      }
    } catch {
      // Keep the status-based message when the body is not JSON.
    }
    throw new Error(detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<{ user: UserPublic }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string, display_name: string) =>
    request<{ user: UserPublic }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, display_name }),
    }),
  logout: () => request<{ status: string }>("/auth/logout", { method: "POST" }),
  me: () => request<UserPublic>("/auth/me"),
  account: () => request<AccountOverview>("/accounts/me"),
  providers: () => request<ProviderStatus[]>("/providers/status"),
  quote: (symbol = "SPY") =>
    request<MarketQuote>(`/providers/market-data/quote?symbol=${encodeURIComponent(symbol)}`),
  users: () => request<UserPublic[]>("/admin/users"),
  updateUser: (id: string, body: { role?: Role; is_active?: boolean }) =>
    request<UserPublic>(`/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  staffStrategies: () => request<StaffStrategy[]>("/staff/strategies"),
  staffCreateDraft: (body: { name: string; description: string; rules_ref: string }) =>
    request<StaffStrategy>("/staff/strategies", { method: "POST", body: JSON.stringify(body) }),
  staffTransition: (id: string, action: "submit" | "approve" | "publish" | "suspend") =>
    request<StaffStrategy>(`/staff/strategies/${id}/${action}`, { method: "POST" }),
  staffRisk: () => request<StaffRisk>("/staff/risk"),
  staffPerformance: () => request<StaffPerformance>("/staff/performance"),
  staffAudit: () => request<AuditEvent[]>("/staff/audit"),
  marketOverview: () => request<MarketOverview>("/market/overview"),
  bars: (symbol: string) => request<MarketBar[]>(`/market/instruments/${encodeURIComponent(symbol)}/bars?limit=120`),
  indicators: (symbol: string) =>
    request<IndicatorSnapshot>(`/market/instruments/${encodeURIComponent(symbol)}/indicators`),
  analysis: (symbol: string) => request<TechnicalAnalysis>(`/intelligence/analysis/${encodeURIComponent(symbol)}`),
  paperAccount: () => request<PaperAccount>("/paper/account"),
  paperDeposit: (amount: string, idempotencyKey: string) =>
    request<PaperMoneyResult>("/paper/deposits", {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ amount }),
    }),
  paperWithdraw: (amount: string, idempotencyKey: string) =>
    request<PaperMoneyResult>("/paper/withdrawals", {
      method: "POST",
      headers: { "Idempotency-Key": idempotencyKey },
      body: JSON.stringify({ amount }),
    }),
  paperActivity: () => request<PaperActivity>("/paper/activity"),
  paperOrder: (body: { client_order_id: string; symbol: string; side: string; quantity: string }) =>
    request<PaperOrderResult>("/paper/orders", { method: "POST", body: JSON.stringify(body) }),
  portfolio: () => request<PortfolioView>("/portfolio"),
  strategies: () => request<PaperStrategy[]>("/strategies"),
  allocations: () => request<AllocationView[]>("/allocations"),
  allocate: (body: { strategy_version_id: string; max_capital: string; risk_limit_fraction: string }) =>
    request<AllocationView>("/allocations", { method: "POST", body: JSON.stringify(body) }),
  participation: (sessionDate: string) =>
    request<ParticipationStatus>(`/participation/${sessionDate}`),
  practiceSession: () => request<PracticeSession>("/practice/session"),
  practiceStatus: (sessionDate: string) =>
    request<PracticeStatus>(`/participation/${sessionDate}/practice`),
  joinPractice: (sessionDate: string) =>
    request<PracticeStatus>(`/participation/${sessionDate}/join`, { method: "POST" }),
  practiceResult: (sessionDate: string) =>
    request<PracticeStatus>(`/participation/${sessionDate}/result`),
  optIn: (sessionDate: string, body: { allocation_id: string; authorized_amount: string }) =>
    request<ParticipationView>(`/participation/${sessionDate}/opt-in`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  cancelOptIn: (sessionDate: string, body: { allocation_id: string; authorized_amount: string }) =>
    request<ParticipationView>(`/participation/${sessionDate}/cancel`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  reconcile: () => request<ReconciliationView>("/paper/reconciliation", { method: "POST" }),
};

export type StaffStrategy = {
  id: string;
  name: string;
  status: string;
  live_eligible: boolean;
  label: string;
  description?: string;
};

export type StaffRisk = {
  label: string;
  allocation_count: number;
  allocated_simulated_capital: string;
  live_trading_enabled: boolean;
};

export type StaffPerformance = {
  label: string;
  paper_orders: number;
  paper_fills: number;
  live_results: null;
};

export type AuditEvent = {
  id: string;
  actor_user_id: string | null;
  action: string;
  detail: string;
  created_at: string;
};

export type MarketOverview = {
  label: string;
  is_live_market_data: boolean;
  instruments: Array<{
    symbol: string;
    name: string;
    asset_class: string;
    quote: MarketQuote;
  }>;
};

export type MarketBar = {
  session_date: string;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: number;
  label: string;
  is_mock: boolean;
};

export type IndicatorSnapshot = {
  symbol: string;
  label: string;
  sma_20: string | null;
  sma_50: string | null;
  rsi_14: string | null;
  macd: string | null;
  available: boolean;
};

export type TechnicalAnalysis = {
  symbol: string;
  label: string;
  last_close: string | null;
  trend: string;
  rsi_state: string;
  disclaimer: string;
};

export type PaperAccount = {
  label: string;
  balance: AccountBalance;
  live_trading_enabled: boolean;
};

export type PaperMoneyResult = {
  label: string;
  cash_usd: string;
  kind: string;
};

export type PaperActivity = {
  label: string;
  items: Array<{ id: string; kind: string; memo: string; recorded_at: string }>;
};

export type PaperOrderResult = {
  id: string;
  symbol: string;
  side: string;
  quantity: string;
  fill_price: string | null;
  label: string;
};

export type PortfolioView = {
  label: string;
  cash_usd: string;
  equity: string;
  unrealized_pnl: string;
  realized_pnl: string;
  positions: Array<{
    symbol: string;
    quantity: string;
    avg_price: string;
    mark: string | null;
    unrealized_pnl: string | null;
    mark_label: string;
  }>;
};

export type PaperStrategy = {
  id: string;
  name: string;
  description: string;
  version_id: string | null;
  label: string;
  disclaimer: string;
};

export type AllocationView = {
  id: string;
  max_capital: string;
  status: string;
  label: string;
  strategy_version_id?: string;
};

export type ParticipationView = {
  opted_in: boolean;
  authorized_amount?: string;
  label: string;
};

export type PracticeSession = {
  session_date: string;
  symbol: string;
  practice_amount: string;
  label: string;
  disclaimer: string;
  live_trading_enabled: boolean;
  environment: string;
  market_data_label: string;
};

export type PracticeStatus = {
  session_date: string;
  symbol: string;
  joined: boolean;
  status: "not_joined" | "pending" | "settled" | "cancelled" | string;
  authorized_amount: string | null;
  practice_amount: string;
  cash_usd: string;
  allocation_id: string | null;
  result: {
    symbol: string;
    quantity: string;
    entry_price: string;
    exit_price: string;
    practice_pnl: string;
    label: string;
    market_data_label: string;
  } | null;
  label: string;
  join_label: string;
  environment: string;
  live_trading_enabled: boolean;
  pooled: boolean;
  disclaimer: string;
  strategy_name: string;
};

export type ParticipationStatus = {
  session_date: string;
  label: string;
  live_trading_enabled: boolean;
  items: Array<{
    allocation_id: string;
    session_date: string;
    opted_in: boolean;
    authorized_amount: string | null;
    label: string;
  }>;
};

export type ReconciliationView = {
  status: string;
  break_count: number;
  ledger_cash: string;
  label: string;
};

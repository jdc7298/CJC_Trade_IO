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

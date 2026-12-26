import { getConfig, localSeedAccountsConfigured } from "./config";
import { asIso, ensureSchema, query } from "./db";
import {
  allocate,
  createDraft,
  ensurePaperAccount,
  getUserByEmail,
  getUserById,
  LedgerError,
  listActivity,
  listAllocations,
  listAllStrategies,
  listPaperStrategies,
  listParticipation,
  optIn,
  paperPerformance,
  participationBlotter,
  portfolioView,
  reconcilePaperAccount,
  riskView,
  simulatedBalance,
  simulatedDeposit,
  simulatedWithdrawal,
  submitPaperOrder,
  syncSimulatedSnapshot,
  transitionStrategy,
  type UserRow,
} from "./finance";
import {
  cancelPracticeJoin,
  joinPracticeTrade,
  practiceSessionView,
  practiceStatus,
  settlePracticeResult,
} from "./practice";
import {
  ApiError,
  clearCookieHeader,
  cookieHeader,
  errorResponse,
  json,
  normalizeEmail,
  readCookie,
  readJson,
} from "./http";
import {
  closesFor,
  getInstrument,
  latestIndicatorSnapshot,
  listBars,
  listInstruments,
  MarketDataValidationError,
  providerStatuses,
  quoteFor,
  SYNTHETIC_DATA_LABEL,
  technicalSummary,
  UNAVAILABLE_QUOTE_LABEL,
  validateSymbol,
} from "./market";
import { Decimal } from "./money";
import { hasPermission, permissionsFor } from "./roles";
import { COOKIE_NAME, createAccessToken, decodeAccessToken, hashPassword, verifyPassword } from "./security";
import { seedLocalAccounts, seedSimulatedTesterData } from "./seed";
import { ensureSessionSecret } from "./session-secret";

const ready = globalThis as unknown as { cjcSeeded?: Promise<void> };

async function ensureReady() {
  await ensureSchema();
  await ensureSessionSecret();
  ready.cjcSeeded ??= seedSimulatedTesterData().catch((error: unknown) => {
    ready.cjcSeeded = undefined;
    throw error;
  });
  await ready.cjcSeeded;
}

function publicUser(user: UserRow) {
  return {
    id: user.id,
    email: user.email,
    display_name: user.display_name,
    role: user.role,
    is_active: user.is_active,
    permissions: permissionsFor(user.role),
    created_at: asIso(user.created_at),
  };
}

async function currentUser(request: Request): Promise<UserRow> {
  const header = request.headers.get("authorization");
  const bearer = header?.toLowerCase().startsWith("bearer ") ? header.slice(7) : null;
  const token = bearer || readCookie(request, COOKIE_NAME);
  if (!token) {
    throw new ApiError(401, "Not authenticated");
  }
  try {
    const payload = await decodeAccessToken(token);
    const user = await getUserById(payload.sub);
    if (!user || !user.is_active) {
      throw new ApiError(401, "Invalid session");
    }
    return user;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(401, "Invalid session");
  }
}

async function requirePermission(request: Request, permission: string): Promise<UserRow> {
  const user = await currentUser(request);
  if (!hasPermission(user.role, permission)) {
    throw new ApiError(403, "Insufficient permissions");
  }
  return user;
}

async function recordAudit(action: string, detail: string, actorUserId: string | null) {
  await query("insert into audit_events (actor_user_id, action, detail) values ($1, $2, $3)", [
    actorUserId,
    action,
    detail,
  ]);
}

function symbolOr400(symbol: string): string {
  try {
    return validateSymbol(symbol);
  } catch (error) {
    throw new ApiError(400, error instanceof Error ? error.message : "Symbol is invalid.");
  }
}

function decimalField(value: unknown, fallback?: string): Decimal {
  const raw = value == null || value === "" ? fallback : String(value);
  if (!raw) {
    throw new ApiError(400, "A numeric amount is required.");
  }
  try {
    return new Decimal(raw);
  } catch {
    throw new ApiError(400, "A numeric amount is required.");
  }
}

async function withCookie(user: UserRow, status = 200): Promise<Response> {
  const settings = getConfig();
  const token = await createAccessToken(user.id, user.role);
  return json({ user: publicUser(user), token_type: "bearer" }, status, {
    "Set-Cookie": cookieHeader(token, settings.jwtExpireMinutes * 60, settings.cookieSecure),
  });
}

export async function handleApi(request: Request, pathParts: string[]): Promise<Response> {
  try {
    await ensureReady();
    const method = request.method.toUpperCase();
    const path = `/${pathParts.join("/")}`;
    const url = new URL(request.url);

    if (method === "GET" && path === "/health") {
      await query("select 1");
      return json({
        status: "ok",
        environment: getConfig().appEnv,
        live_trading_enabled: false,
        brokerage_connected: false,
        database: "postgresql",
      });
    }

    if (method === "POST" && path === "/auth/register") {
      const body = await readJson(request);
      const email = normalizeEmail(String(body.email ?? ""));
      const password = String(body.password ?? "");
      const displayName = String(body.display_name ?? "").trim();
      if (password.length < 10 || password.length > 128 || !displayName) {
        throw new ApiError(422, "Invalid registration details");
      }
      if (await getUserByEmail(email)) {
        throw new ApiError(409, "Email already registered");
      }
      const user = (
        await query<UserRow>(
          `insert into users (email, display_name, password_hash, role, is_active)
           values ($1, $2, $3, 'customer', true) returning *`,
          [email, displayName, hashPassword(password)],
        )
      )[0];
      await query("insert into simulated_accounts (user_id, cash_usd) values ($1, 100000.00)", [user.id]);
      const paper = await ensurePaperAccount(user.id);
      await syncSimulatedSnapshot(user.id, paper.id);
      await recordAudit("auth.register", `Registered ${user.email}`, user.id);
      return withCookie(user, 201);
    }

    if (method === "POST" && path === "/auth/login") {
      const body = await readJson(request);
      const email = normalizeEmail(String(body.email ?? ""));
      const password = String(body.password ?? "");
      const user = await getUserByEmail(email);
      if (!user || !verifyPassword(password, user.password_hash)) {
        throw new ApiError(401, "Invalid email or password");
      }
      if (!user.is_active) {
        throw new ApiError(403, "Account is disabled");
      }
      await recordAudit("auth.login", `Login ${user.email}`, user.id);
      return withCookie(user);
    }

    if (method === "POST" && path === "/auth/logout") {
      return json({ status: "ok" }, 200, {
        "Set-Cookie": clearCookieHeader(getConfig().cookieSecure),
      });
    }

    if (method === "GET" && path === "/auth/me") {
      return json(publicUser(await currentUser(request)));
    }

    if (method === "POST" && path === "/auth/dev/seed") {
      const settings = getConfig();
      if (!["development", "test"].includes(settings.appEnv) || !localSeedAccountsConfigured(settings)) {
        throw new ApiError(404, "Not found");
      }
      await seedLocalAccounts();
      return json({ status: "seeded" });
    }

    if (method === "GET" && path === "/accounts/me") {
      const user = await requirePermission(request, "account.read_self");
      const paper = await ensurePaperAccount(user.id);
      const cash = await syncSimulatedSnapshot(user.id, paper.id);
      return json({
        user_id: user.id,
        brokerage_connected: false,
        live_trading_enabled: false,
        balance: simulatedBalance(cash),
      });
    }

    if (method === "POST" && path === "/accounts/live-orders") {
      await requirePermission(request, "account.read_self");
      throw new ApiError(403, "Live trading is disabled. No brokerage orders can be submitted.");
    }

    if (method === "GET" && path === "/providers/status") {
      await requirePermission(request, "providers.read");
      return json(providerStatuses(getConfig().aiProvider));
    }

    if (method === "GET" && path === "/providers/market-data/quote") {
      await requirePermission(request, "providers.read");
      return json(await quoteFor(url.searchParams.get("symbol") ?? "SPY"));
    }

    if (method === "GET" && path === "/market/overview") {
      await requirePermission(request, "providers.read");
      const instruments = [];
      for (const instrument of await listInstruments()) {
        instruments.push({
          symbol: instrument.symbol,
          name: instrument.name,
          asset_class: instrument.asset_class,
          quote: await quoteFor(instrument.symbol),
        });
      }
      return json({
        environment: "simulated",
        label: SYNTHETIC_DATA_LABEL,
        is_live_market_data: false,
        provider: providerStatuses(getConfig().aiProvider)[1],
        instruments,
      });
    }

    if (method === "GET" && path === "/market/instruments") {
      await requirePermission(request, "providers.read");
      return json(
        (await listInstruments()).map((row) => ({
          ...row,
          label: SYNTHETIC_DATA_LABEL,
          is_live_market_data: false,
        })),
      );
    }

    const quoteMatch = path.match(/^\/market\/instruments\/([^/]+)\/quote$/);
    if (method === "GET" && quoteMatch) {
      await requirePermission(request, "providers.read");
      return json(await quoteFor(symbolOr400(decodeURIComponent(quoteMatch[1]))));
    }

    const barsMatch = path.match(/^\/market\/instruments\/([^/]+)\/bars$/);
    if (method === "GET" && barsMatch) {
      await requirePermission(request, "providers.read");
      const symbol = symbolOr400(decodeURIComponent(barsMatch[1]));
      if (!(await getInstrument(symbol))) {
        throw new ApiError(404, "Instrument not found");
      }
      const limit = Math.min(365, Math.max(1, Number(url.searchParams.get("limit") ?? "120")));
      return json(await listBars(symbol, limit));
    }

    const indicatorsMatch = path.match(/^\/market\/instruments\/([^/]+)\/indicators$/);
    if (method === "GET" && indicatorsMatch) {
      await requirePermission(request, "providers.read");
      const symbol = symbolOr400(decodeURIComponent(indicatorsMatch[1]));
      if (!(await getInstrument(symbol))) {
        throw new ApiError(404, "Instrument not found");
      }
      const closes = await closesFor(symbol);
      const snapshot = latestIndicatorSnapshot(closes);
      return json({
        symbol,
        label: snapshot.available ? SYNTHETIC_DATA_LABEL : UNAVAILABLE_QUOTE_LABEL,
        is_live_market_data: false,
        source: closes.length ? "synthetic" : "unavailable",
        ...snapshot,
      });
    }

    const analysisMatch = path.match(/^\/intelligence\/analysis\/([^/]+)$/);
    if (method === "GET" && analysisMatch) {
      await requirePermission(request, "providers.read");
      const symbol = symbolOr400(decodeURIComponent(analysisMatch[1]));
      if (!(await getInstrument(symbol))) {
        throw new ApiError(404, "Instrument not found");
      }
      const summary = technicalSummary(symbol, await closesFor(symbol));
      await query(
        "insert into research_artifacts (author_type, model_provider, symbol, content, grounded) values ('deterministic', 'none', $1, $2, true)",
        [symbol, JSON.stringify(summary)],
      );
      return json(summary);
    }

    if (method === "GET" && path === "/paper/account") {
      const user = await requirePermission(request, "paper.read_self");
      const paper = await ensurePaperAccount(user.id);
      const cash = await syncSimulatedSnapshot(user.id, paper.id);
      return json({
        environment: "simulated",
        label: paper.label,
        account_id: paper.id,
        balance: simulatedBalance(cash),
        live_trading_enabled: false,
        brokerage_connected: false,
      });
    }

    if (method === "POST" && (path === "/paper/deposits" || path === "/paper/withdrawals")) {
      const user = await requirePermission(request, "paper.write_self");
      const body = await readJson(request);
      const key = request.headers.get("idempotency-key") || String(body.idempotency_key ?? "");
      if (!key) {
        throw new ApiError(400, "Idempotency key is required.");
      }
      const amount = decimalField(body.amount);
      try {
        if (path === "/paper/deposits") {
          const result = await simulatedDeposit(user.id, amount, key);
          await recordAudit("paper.deposit", `Simulated deposit ${amount.toFixed()}`, user.id);
          return json({
            transaction_id: result.txn.id,
            kind: result.txn.kind,
            label: "SIMULATED DEPOSIT — not a real deposit",
            cash_usd: result.cash.toFixed(2),
            environment: "simulated",
          });
        }
        const result = await simulatedWithdrawal(user.id, amount, key);
        await recordAudit("paper.withdrawal", `Simulated withdrawal ${amount.toFixed()}`, user.id);
        return json({
          transaction_id: result.txn.id,
          kind: result.txn.kind,
          status: "posted",
          label: "SIMULATED WITHDRAWAL — not a real withdrawal",
          cash_usd: result.cash.toFixed(2),
          environment: "simulated",
        });
      } catch (error) {
        if (error instanceof LedgerError) {
          throw new ApiError(400, error.message);
        }
        throw error;
      }
    }

    if (method === "GET" && path === "/paper/activity") {
      const user = await requirePermission(request, "paper.read_self");
      const paper = await ensurePaperAccount(user.id);
      return json({
        environment: "simulated",
        label: "SIMULATED ACTIVITY — not brokerage history",
        items: await listActivity(paper.id),
      });
    }

    if (method === "POST" && path === "/paper/orders") {
      const user = await requirePermission(request, "paper.write_self");
      const body = await readJson(request);
      try {
        const result = await submitPaperOrder(
          user.id,
          String(body.client_order_id ?? ""),
          String(body.symbol ?? ""),
          String(body.side ?? ""),
          decimalField(body.quantity),
        );
        await recordAudit("paper.order", `${body.side} ${body.quantity} ${body.symbol}`, user.id);
        return json(result);
      } catch (error) {
        if (error instanceof LedgerError || error instanceof MarketDataValidationError) {
          throw new ApiError(400, error.message);
        }
        throw error;
      }
    }

    if (method === "GET" && path === "/portfolio") {
      const user = await requirePermission(request, "paper.read_self");
      return json(await portfolioView(user.id));
    }

    if (method === "GET" && path === "/strategies") {
      await requirePermission(request, "paper.read_self");
      return json(await listPaperStrategies());
    }

    if (method === "POST" && path === "/allocations") {
      const user = await requirePermission(request, "paper.write_self");
      const body = await readJson(request);
      try {
        const allocation = await allocate(
          user.id,
          String(body.strategy_version_id ?? ""),
          decimalField(body.max_capital),
          decimalField(body.risk_limit_fraction, "0.01"),
        );
        return json({
          id: allocation.id,
          max_capital: String(allocation.max_capital),
          status: allocation.status,
          label: "SIMULATED ALLOCATION — not a transfer to the company",
          environment: "simulated",
        });
      } catch (error) {
        if (error instanceof LedgerError) {
          throw new ApiError(400, error.message);
        }
        throw error;
      }
    }

    if (method === "GET" && path === "/allocations") {
      const user = await requirePermission(request, "paper.read_self");
      return json(await listAllocations(user.id));
    }

    if (method === "GET" && path === "/practice/session") {
      await requirePermission(request, "paper.read_self");
      try {
        return json(await practiceSessionView());
      } catch (error) {
        if (error instanceof LedgerError) {
          throw new ApiError(400, error.message);
        }
        throw error;
      }
    }

    const participationMatch = path.match(/^\/participation\/([^/]+)$/);
    if (method === "GET" && participationMatch) {
      const user = await requirePermission(request, "paper.read_self");
      const sessionDate = participationMatch[1];
      return json({
        session_date: sessionDate,
        items: await listParticipation(user.id, sessionDate),
        label: "SIMULATED PARTICIPATION STATUS — not a live trading session",
        live_trading_enabled: false,
      });
    }

    const joinMatch = path.match(/^\/participation\/([^/]+)\/join$/);
    if (method === "POST" && joinMatch) {
      const user = await requirePermission(request, "paper.write_self");
      try {
        const view = await joinPracticeTrade(user.id, joinMatch[1]);
        await recordAudit("practice.join", `Joined sample practice session ${joinMatch[1]}`, user.id);
        return json(view);
      } catch (error) {
        if (error instanceof LedgerError) {
          throw new ApiError(400, error.message);
        }
        throw error;
      }
    }

    const practiceMatch = path.match(/^\/participation\/([^/]+)\/practice$/);
    if (method === "GET" && practiceMatch) {
      const user = await requirePermission(request, "paper.read_self");
      return json(await practiceStatus(user.id, practiceMatch[1]));
    }

    const resultMatch = path.match(/^\/participation\/([^/]+)\/result$/);
    if (method === "GET" && resultMatch) {
      const user = await requirePermission(request, "paper.read_self");
      try {
        return json(await settlePracticeResult(user.id, resultMatch[1]));
      } catch (error) {
        if (error instanceof LedgerError) {
          throw new ApiError(400, error.message);
        }
        throw error;
      }
    }

    const optInMatch = path.match(/^\/participation\/([^/]+)\/opt-in$/);
    if (method === "POST" && optInMatch) {
      const user = await requirePermission(request, "paper.write_self");
      const body = await readJson(request);
      try {
        const day = await optIn(user.id, String(body.allocation_id ?? ""), optInMatch[1], decimalField(body.authorized_amount));
        return json({
          id: day.id,
          session_date: String(day.session_date).slice(0, 10),
          opted_in: day.opted_in,
          authorized_amount: String(day.authorized_amount),
          label: "VOLUNTARY SIMULATED OPT-IN — capital stays in the paper account",
        });
      } catch (error) {
        if (error instanceof LedgerError) {
          throw new ApiError(400, error.message);
        }
        throw error;
      }
    }

    const cancelMatch = path.match(/^\/participation\/([^/]+)\/cancel$/);
    if (method === "POST" && cancelMatch) {
      const user = await requirePermission(request, "paper.write_self");
      const body = await readJson(request);
      try {
        const day = await cancelPracticeJoin(user.id, String(body.allocation_id ?? ""), cancelMatch[1]);
        return json({
          id: day.id,
          session_date: String(day.session_date).slice(0, 10),
          opted_in: day.opted_in,
          label: "SIMULATED OPT-IN CANCELLED",
        });
      } catch (error) {
        if (error instanceof LedgerError) {
          throw new ApiError(400, error.message);
        }
        throw error;
      }
    }

    if (method === "POST" && path === "/paper/reconciliation") {
      const user = await requirePermission(request, "paper.read_self");
      return json(await reconcilePaperAccount(user.id));
    }

    if (method === "GET" && path === "/staff/strategies") {
      await requirePermission(request, "staff.strategies.write");
      return json(await listAllStrategies());
    }

    if (method === "POST" && path === "/staff/strategies") {
      const staff = await requirePermission(request, "staff.strategies.write");
      const body = await readJson(request);
      try {
        const strategy = await createDraft(String(body.name ?? ""), String(body.description ?? ""), String(body.rules_ref ?? ""));
        await recordAudit("staff.strategy.draft", `Drafted ${strategy.name}`, staff.id);
        return json({
          id: strategy.id,
          name: strategy.name,
          status: strategy.status,
          live_eligible: false,
          label: "PAPER / STAFF STRATEGY RECORD — live eligibility disabled",
        });
      } catch (error) {
        if (error instanceof LedgerError) {
          throw new ApiError(400, error.message);
        }
        throw error;
      }
    }

    const staffAction = path.match(/^\/staff\/strategies\/([^/]+)\/(submit|approve|publish|suspend)$/);
    if (method === "POST" && staffAction) {
      const staff = await requirePermission(request, "staff.strategies.write");
      const targets: Record<string, string> = {
        submit: "in_validation",
        approve: "approved",
        publish: "paper_eligible",
        suspend: "suspended",
      };
      const actions: Record<string, string> = {
        submit: "staff.strategy.submit",
        approve: "staff.strategy.approve",
        publish: "staff.strategy.publish",
        suspend: "staff.strategy.suspend",
      };
      try {
        const strategy = await transitionStrategy(staffAction[1], targets[staffAction[2]]);
        await recordAudit(actions[staffAction[2]], `${strategy.name} -> ${strategy.status}`, staff.id);
        return json({
          id: strategy.id,
          name: strategy.name,
          status: strategy.status,
          live_eligible: false,
          label: "PAPER / STAFF STRATEGY RECORD — live eligibility disabled",
        });
      } catch (error) {
        if (error instanceof LedgerError) {
          throw new ApiError(400, error.message);
        }
        throw error;
      }
    }

    if (method === "GET" && path === "/staff/performance") {
      await requirePermission(request, "staff.risk.read");
      return json(await paperPerformance());
    }
    if (method === "GET" && path === "/staff/participation") {
      await requirePermission(request, "staff.participation.read");
      return json(await participationBlotter());
    }
    if (method === "GET" && path === "/staff/risk") {
      await requirePermission(request, "staff.risk.read");
      return json(await riskView());
    }
    if (method === "GET" && path === "/staff/audit") {
      await requirePermission(request, "admin.audit.read");
      const events = await query<{
        id: string;
        actor_user_id: string | null;
        action: string;
        detail: string;
        created_at: unknown;
      }>("select id, actor_user_id, action, detail, created_at from audit_events order by created_at desc limit 100");
      return json(events.map((event) => ({ ...event, created_at: asIso(event.created_at) })));
    }

    if (method === "POST" && path.startsWith("/staff/customers/") && path.endsWith("/paper-deposits")) {
      await requirePermission(request, "staff.strategies.write");
      throw new ApiError(403, "Staff cannot move customer money. Simulated deposits stay customer-initiated.");
    }
    if (method === "POST" && path === "/staff/live-orders") {
      await requirePermission(request, "staff.strategies.write");
      throw new ApiError(403, "Live orders are disabled. Staff cannot place live orders.");
    }

    if (method === "GET" && path === "/admin/users") {
      await requirePermission(request, "admin.users.read");
      const users = await query<UserRow>("select * from users order by created_at asc");
      return json(users.map(publicUser));
    }

    const adminUser = path.match(/^\/admin\/users\/([^/]+)$/);
    if (method === "PATCH" && adminUser) {
      const admin = await requirePermission(request, "admin.users.write");
      const user = await getUserById(adminUser[1]);
      if (!user) {
        throw new ApiError(404, "User not found");
      }
      const body = await readJson(request);
      let role = user.role;
      let active = user.is_active;
      if (typeof body.role === "string") {
        if (user.id === admin.id && body.role !== "admin") {
          throw new ApiError(400, "Administrators cannot remove their own admin role.");
        }
        role = body.role;
      }
      if (typeof body.is_active === "boolean") {
        if (user.id === admin.id && body.is_active === false) {
          throw new ApiError(400, "Administrators cannot disable their own account.");
        }
        active = body.is_active;
      }
      const updated = (
        await query<UserRow>("update users set role = $1, is_active = $2, updated_at = now() where id = $3 returning *", [
          role,
          active,
          user.id,
        ])
      )[0];
      await recordAudit("admin.user.update", `Updated ${updated.email} role=${updated.role} active=${updated.is_active}`, admin.id);
      return json(publicUser(updated));
    }

    if (method === "GET" && path === "/admin/audit") {
      await requirePermission(request, "admin.audit.read");
      const events = await query<{
        id: string;
        actor_user_id: string | null;
        action: string;
        detail: string;
        created_at: unknown;
      }>("select id, actor_user_id, action, detail, created_at from audit_events order by created_at desc limit 100");
      return json(events.map((event) => ({ ...event, created_at: asIso(event.created_at) })));
    }

    throw new ApiError(404, "Not found");
  } catch (error) {
    return errorResponse(error);
  }
}

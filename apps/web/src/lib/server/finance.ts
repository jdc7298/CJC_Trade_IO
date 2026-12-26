import { asDateOnly, asIso, query, withTransaction } from "./db";
import { Decimal, money } from "./money";
import { latestBar, SYNTHETIC_DATA_LABEL, validateSymbol } from "./market";
import type { QueryFn } from "./db";

export class LedgerError extends Error {}

const SIMULATED_ACCOUNT_LABEL = "SIMULATED PAPER ACCOUNT — not a brokerage account";
const OPENING_CASH = money("100000.00");

export type UserRow = {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  role: string;
  is_active: boolean;
  created_at: unknown;
};

export async function getUserById(id: string): Promise<UserRow | null> {
  const rows = await query<UserRow>("select * from users where id = $1", [id]);
  return rows[0] ?? null;
}

export async function getUserByEmail(email: string): Promise<UserRow | null> {
  const rows = await query<UserRow>("select * from users where email = $1", [email]);
  return rows[0] ?? null;
}

async function ledgerAccount(q: QueryFn, paperAccountId: string, code: string): Promise<string> {
  const existing = await q<{ id: string }>(
    "select id from ledger_accounts where paper_account_id = $1 and code = $2",
    [paperAccountId, code],
  );
  if (existing[0]) {
    return existing[0].id;
  }
  const created = await q<{ id: string }>(
    "insert into ledger_accounts (paper_account_id, code, currency_or_instrument) values ($1, $2, 'USD') returning id",
    [paperAccountId, code],
  );
  return created[0].id;
}

export async function cashBalance(paperAccountId: string, q: QueryFn = query): Promise<Decimal> {
  const cashId = await ledgerAccount(q, paperAccountId, "cash");
  const entries = await q<{ amount: unknown; direction: string }>(
    "select amount, direction from ledger_entries where ledger_account_id = $1",
    [cashId],
  );
  let total = new Decimal(0);
  for (const entry of entries) {
    total = entry.direction === "debit" ? total.plus(String(entry.amount)) : total.minus(String(entry.amount));
  }
  return money(total);
}

async function postTransaction(
  q: QueryFn,
  paperAccountId: string,
  kind: string,
  idempotencyKey: string,
  memo: string,
  lines: Array<[string, Decimal, "debit" | "credit"]>,
) {
  const existing = await q<{ id: string; kind: string }>(
    "select id, kind from ledger_transactions where paper_account_id = $1 and idempotency_key = $2",
    [paperAccountId, idempotencyKey],
  );
  if (existing[0]) {
    return existing[0];
  }
  const debit = lines.filter((line) => line[2] === "debit").reduce((sum, line) => sum.plus(line[1]), new Decimal(0));
  const credit = lines.filter((line) => line[2] === "credit").reduce((sum, line) => sum.plus(line[1]), new Decimal(0));
  if (!money(debit).eq(money(credit))) {
    throw new LedgerError("Ledger transaction must balance to zero.");
  }
  if (lines.some((line) => line[1].lte(0))) {
    throw new LedgerError("Ledger amounts must be positive.");
  }
  const txn = await q<{ id: string; kind: string }>(
    "insert into ledger_transactions (paper_account_id, kind, idempotency_key, memo) values ($1, $2, $3, $4) returning id, kind",
    [paperAccountId, kind, idempotencyKey, memo],
  );
  for (const [code, amount, direction] of lines) {
    const accountId = await ledgerAccount(q, paperAccountId, code);
    await q(
      "insert into ledger_entries (transaction_id, ledger_account_id, amount, direction) values ($1, $2, $3, $4)",
      [txn[0].id, accountId, money(amount).toFixed(2), direction],
    );
  }
  return txn[0];
}

export async function ensurePaperAccount(userId: string, q: QueryFn = query) {
  const existing = await q<{ id: string; label: string }>("select id, label from paper_accounts where user_id = $1", [
    userId,
  ]);
  if (existing[0]) {
    return existing[0];
  }
  const created = await q<{ id: string; label: string }>(
    "insert into paper_accounts (user_id, label) values ($1, $2) returning id, label",
    [userId, SIMULATED_ACCOUNT_LABEL],
  );
  await ledgerAccount(q, created[0].id, "cash");
  await ledgerAccount(q, created[0].id, "clearing");
  await ledgerAccount(q, created[0].id, "equity");
  await postTransaction(q, created[0].id, "simulated_deposit", `opening-${userId}`, "Opening simulated cash. Not a real deposit.", [
    ["cash", OPENING_CASH, "debit"],
    ["clearing", OPENING_CASH, "credit"],
  ]);
  return created[0];
}

export async function syncSimulatedSnapshot(userId: string, paperAccountId: string, q: QueryFn = query) {
  const cash = await cashBalance(paperAccountId, q);
  const snapshot = await q<{ id: string }>("select id from simulated_accounts where user_id = $1", [userId]);
  if (!snapshot[0]) {
    await q("insert into simulated_accounts (user_id, cash_usd) values ($1, $2)", [userId, cash.toFixed(2)]);
  } else {
    await q("update simulated_accounts set cash_usd = $1 where user_id = $2", [cash.toFixed(2), userId]);
  }
  return cash;
}

export async function simulatedDeposit(userId: string, amount: Decimal, idempotencyKey: string) {
  return withTransaction(async (q) => {
    const paper = await ensurePaperAccount(userId, q);
    const value = money(amount);
    if (value.lte(0)) {
      throw new LedgerError("Simulated deposit must be positive.");
    }
    const txn = await postTransaction(
      q,
      paper.id,
      "simulated_deposit",
      idempotencyKey,
      "SIMULATED DEPOSIT — not a bank or brokerage transfer",
      [
        ["cash", value, "debit"],
        ["clearing", value, "credit"],
      ],
    );
    await syncSimulatedSnapshot(userId, paper.id, q);
    return { txn, cash: await cashBalance(paper.id, q) };
  });
}

export async function simulatedWithdrawal(userId: string, amount: Decimal, idempotencyKey: string) {
  return withTransaction(async (q) => {
    const paper = await ensurePaperAccount(userId, q);
    const value = money(amount);
    if (value.lte(0)) {
      throw new LedgerError("Simulated withdrawal must be positive.");
    }
    const available = await cashBalance(paper.id, q);
    if (value.gt(available)) {
      throw new LedgerError("Insufficient simulated cash for withdrawal.");
    }
    const txn = await postTransaction(
      q,
      paper.id,
      "simulated_withdrawal",
      idempotencyKey,
      "SIMULATED WITHDRAWAL — not a bank or brokerage transfer",
      [
        ["clearing", value, "debit"],
        ["cash", value, "credit"],
      ],
    );
    await syncSimulatedSnapshot(userId, paper.id, q);
    return { txn, cash: await cashBalance(paper.id, q) };
  });
}

export async function listActivity(paperAccountId: string) {
  const rows = await query<{ id: string; kind: string; memo: string; recorded_at: unknown }>(
    "select id, kind, memo, recorded_at from ledger_transactions where paper_account_id = $1 order by recorded_at desc",
    [paperAccountId],
  );
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    memo: row.memo,
    recorded_at: asIso(row.recorded_at),
  }));
}

async function positionsFor(paperAccountId: string, q: QueryFn = query) {
  const orders = await q<{ id: string; symbol: string; side: string }>(
    "select id, symbol, side from paper_orders where paper_account_id = $1 order by submitted_at asc",
    [paperAccountId],
  );
  const positions: Record<string, { quantity: Decimal; cost: Decimal; realized: Decimal }> = {};
  for (const order of orders) {
    const fills = await q<{ quantity: unknown; price: unknown }>(
      "select quantity, price from paper_fills where paper_order_id = $1",
      [order.id],
    );
    const fill = fills[0];
    if (!fill) {
      continue;
    }
    const pos = (positions[order.symbol] ??= {
      quantity: new Decimal(0),
      cost: new Decimal(0),
      realized: new Decimal(0),
    });
    const quantity = new Decimal(String(fill.quantity));
    const price = new Decimal(String(fill.price));
    if (order.side === "buy") {
      pos.cost = pos.cost.plus(quantity.mul(price));
      pos.quantity = pos.quantity.plus(quantity);
    } else {
      if (quantity.gt(pos.quantity)) {
        throw new LedgerError("Cannot sell more than the simulated position.");
      }
      const avg = pos.quantity.eq(0) ? new Decimal(0) : pos.cost.div(pos.quantity);
      pos.realized = pos.realized.plus(quantity.mul(price.minus(avg)));
      pos.quantity = pos.quantity.minus(quantity);
      pos.cost = pos.cost.minus(quantity.mul(avg));
    }
  }
  return Object.fromEntries(
    Object.entries(positions).filter(([, pos]) => !pos.quantity.eq(0) || !pos.realized.eq(0)),
  );
}

export async function submitPaperOrder(
  userId: string,
  clientOrderId: string,
  symbol: string,
  side: string,
  quantity: Decimal,
  fillPrice?: Decimal,
  liquidityAssumption = "synthetic_last_close",
) {
  return withTransaction(async (q) => {
    const paper = await ensurePaperAccount(userId, q);
    const cleaned = validateSymbol(symbol);
    const normalizedSide = side.toLowerCase();
    if (!["buy", "sell"].includes(normalizedSide)) {
      throw new LedgerError("Side must be buy or sell.");
    }
    if (quantity.lte(0)) {
      throw new LedgerError("Quantity must be positive.");
    }
    const existing = await q<{ id: string; client_order_id: string; symbol: string; side: string; quantity: unknown; status: string }>(
      "select id, client_order_id, symbol, side, quantity, status from paper_orders where paper_account_id = $1 and client_order_id = $2",
      [paper.id, clientOrderId],
    );
    if (existing[0]) {
      const fill = (
        await q<{ price: unknown; label: string }>("select price, label from paper_fills where paper_order_id = $1", [
          existing[0].id,
        ])
      )[0];
      return orderView(existing[0], fill ?? null);
    }
    let price: Decimal;
    if (fillPrice) {
      price = fillPrice;
      if (price.lte(0)) {
        throw new LedgerError("Fill price must be positive.");
      }
    } else {
      const bar = await latestBar(cleaned, q);
      if (!bar) {
        throw new LedgerError("No synthetic mark is available for this symbol.");
      }
      price = new Decimal(bar.close);
    }
    const notional = money(quantity.mul(price));
    const cash = await cashBalance(paper.id, q);
    const held = (await positionsFor(paper.id, q))[cleaned]?.quantity ?? new Decimal(0);
    if (normalizedSide === "buy" && notional.gt(cash)) {
      throw new LedgerError("Insufficient simulated cash for paper buy.");
    }
    if (normalizedSide === "sell" && quantity.gt(held)) {
      throw new LedgerError("Insufficient simulated position for paper sell.");
    }
    const order = (
      await q<{ id: string; client_order_id: string; symbol: string; side: string; quantity: unknown; status: string }>(
        `insert into paper_orders (paper_account_id, client_order_id, symbol, side, quantity, order_type, status)
         values ($1, $2, $3, $4, $5, 'market', 'filled')
         returning id, client_order_id, symbol, side, quantity, status`,
        [paper.id, clientOrderId, cleaned, normalizedSide, quantity.toFixed(4)],
      )
    )[0];
    const fill = (
      await q<{ price: unknown; label: string }>(
        "insert into paper_fills (paper_order_id, quantity, price, liquidity_assumption) values ($1, $2, $3, $4) returning price, label",
        [order.id, quantity.toFixed(4), price.toFixed(6), liquidityAssumption],
      )
    )[0];
    if (normalizedSide === "buy") {
      await postTransaction(q, paper.id, "fill", `fill-${clientOrderId}`, `SIMULATED BUY ${quantity.toFixed()} ${cleaned} @ ${price.toFixed()}`, [
        ["equity", notional, "debit"],
        ["cash", notional, "credit"],
      ]);
    } else {
      await postTransaction(q, paper.id, "fill", `fill-${clientOrderId}`, `SIMULATED SELL ${quantity.toFixed()} ${cleaned} @ ${price.toFixed()}`, [
        ["cash", notional, "debit"],
        ["equity", notional, "credit"],
      ]);
    }
    await syncSimulatedSnapshot(userId, paper.id, q);
    return orderView(order, fill);
  });
}

function orderView(
  order: { id: string; client_order_id: string; symbol: string; side: string; quantity: unknown; status: string },
  fill: { price: unknown; label: string } | null,
) {
  return {
    id: order.id,
    client_order_id: order.client_order_id,
    symbol: order.symbol,
    side: order.side,
    quantity: String(order.quantity),
    status: order.status,
    environment: "simulated",
    label: "SIMULATED PAPER ORDER — not a live brokerage order",
    fill_price: fill ? String(fill.price) : null,
    fill_label: fill?.label ?? null,
    mark_source: "synthetic",
    is_live_market_data: false,
  };
}

export async function portfolioView(userId: string) {
  const paper = await ensurePaperAccount(userId);
  const cash = await cashBalance(paper.id);
  const positions = [];
  let marketValue = new Decimal(0);
  let unrealized = new Decimal(0);
  let realized = new Decimal(0);
  for (const [symbol, pos] of Object.entries(await positionsFor(paper.id))) {
    realized = realized.plus(pos.realized);
    if (pos.quantity.eq(0)) {
      continue;
    }
    const avg = pos.cost.div(pos.quantity);
    const bar = await latestBar(symbol);
    const mark = bar ? new Decimal(bar.close) : null;
    const value = mark ? money(pos.quantity.mul(mark)) : null;
    const upnl = mark ? money(mark.minus(avg).mul(pos.quantity)) : null;
    if (value) {
      marketValue = marketValue.plus(value);
    }
    if (upnl) {
      unrealized = unrealized.plus(upnl);
    }
    positions.push({
      symbol,
      quantity: pos.quantity.toFixed(),
      avg_price: avg.toDecimalPlaces(4).toFixed(4),
      mark: mark ? mark.toFixed() : null,
      market_value: value ? value.toFixed(2) : null,
      unrealized_pnl: upnl ? upnl.toFixed(2) : null,
      mark_label: mark ? SYNTHETIC_DATA_LABEL : "UNAVAILABLE — no synthetic mark",
    });
  }
  const equity = cash.plus(marketValue);
  return {
    environment: "simulated",
    label: "SIMULATED PORTFOLIO — not a brokerage portfolio",
    is_brokerage_balance: false,
    cash_usd: cash.toFixed(2),
    market_value: money(marketValue).toFixed(2),
    equity: money(equity).toFixed(2),
    unrealized_pnl: money(unrealized).toFixed(2),
    realized_pnl: money(realized).toFixed(2),
    positions,
    live_trading_enabled: false,
  };
}

export const SAMPLE_STRATEGY_NAME = "Sample Trend Overlay";

export async function seedSampleStrategy() {
  const existing = await query<{ id: string }>("select id from strategies where name = $1", [SAMPLE_STRATEGY_NAME]);
  if (existing[0]) {
    return;
  }
  const strategy = (
    await query<{ id: string }>(
      `insert into strategies (name, description, status, live_eligible)
       values ($1, $2, 'paper_eligible', false) returning id`,
      [
        SAMPLE_STRATEGY_NAME,
        "Simulated sample strategy for paper participation. Past or paper results do not predict future results. Live eligibility is disabled.",
      ],
    )
  )[0];
  await query("insert into strategy_versions (strategy_id, version, rules_ref) values ($1, 1, $2)", [
    strategy.id,
    "Hold sample ETF exposure within allocated simulated capital after daily opt-in.",
  ]);
}

export async function listPaperStrategies() {
  await seedSampleStrategy();
  const rows = await query<{ id: string; name: string; description: string; status: string }>(
    "select id, name, description, status from strategies where status = 'paper_eligible'",
  );
  const result = [];
  for (const strategy of rows) {
    const version = (
      await query<{ id: string }>(
        "select id from strategy_versions where strategy_id = $1 order by version desc limit 1",
        [strategy.id],
      )
    )[0];
    result.push({
      id: strategy.id,
      name: strategy.name,
      description: strategy.description,
      status: strategy.status,
      live_eligible: false,
      version_id: version?.id ?? null,
      label: "PAPER STRATEGY — not live eligible",
      disclaimer: "No guaranteed returns. Participation is voluntary.",
    });
  }
  return result;
}

export async function allocate(
  userId: string,
  strategyVersionId: string,
  maxCapital: Decimal,
  riskLimitFraction: Decimal,
) {
  const paper = await ensurePaperAccount(userId);
  const version = (await query<{ id: string; strategy_id: string }>("select id, strategy_id from strategy_versions where id = $1", [strategyVersionId]))[0];
  if (!version) {
    throw new LedgerError("Strategy version not found.");
  }
  const strategy = (await query<{ status: string }>("select status from strategies where id = $1", [version.strategy_id]))[0];
  if (!strategy || strategy.status !== "paper_eligible") {
    throw new LedgerError("Strategy is not paper eligible.");
  }
  const cash = await cashBalance(paper.id);
  if (maxCapital.lte(0) || maxCapital.gt(cash)) {
    throw new LedgerError("Allocation cannot exceed available simulated cash.");
  }
  return (
    await query<{ id: string; max_capital: unknown; status: string }>(
      `insert into strategy_allocations
        (user_id, paper_account_id, strategy_version_id, max_capital, risk_limit_fraction, status)
       values ($1, $2, $3, $4, $5, 'active')
       returning id, max_capital, status`,
      [userId, paper.id, version.id, money(maxCapital).toFixed(2), riskLimitFraction.toFixed(4)],
    )
  )[0];
}

export async function listAllocations(userId: string) {
  const rows = await query<{
    id: string;
    strategy_version_id: string;
    max_capital: unknown;
    risk_limit_fraction: unknown;
    status: string;
  }>("select id, strategy_version_id, max_capital, risk_limit_fraction, status from strategy_allocations where user_id = $1", [
    userId,
  ]);
  return rows.map((row) => ({
    id: row.id,
    strategy_version_id: row.strategy_version_id,
    max_capital: String(row.max_capital),
    risk_limit_fraction: String(row.risk_limit_fraction),
    status: row.status,
    label: "SIMULATED ALLOCATION — not a transfer to the company",
  }));
}

export async function optIn(userId: string, allocationId: string, sessionDate: string, amount: Decimal) {
  const allocation = (
    await query<{ id: string; user_id: string; max_capital: unknown }>(
      "select id, user_id, max_capital from strategy_allocations where id = $1",
      [allocationId],
    )
  )[0];
  if (!allocation || allocation.user_id !== userId) {
    throw new LedgerError("Allocation not found.");
  }
  if (amount.lte(0) || amount.gt(String(allocation.max_capital))) {
    throw new LedgerError("Authorized amount must be within the allocation.");
  }
  const existing = (
    await query<{ id: string }>(
      "select id from participation_days where allocation_id = $1 and session_date = $2",
      [allocation.id, sessionDate],
    )
  )[0];
  if (existing) {
    return (
      await query<{ id: string; session_date: unknown; opted_in: boolean; authorized_amount: unknown }>(
        `update participation_days
         set opted_in = true, authorized_amount = $1, cancelled_at = null
         where id = $2
         returning id, session_date, opted_in, authorized_amount`,
        [money(amount).toFixed(2), existing.id],
      )
    )[0];
  }
  return (
    await query<{ id: string; session_date: unknown; opted_in: boolean; authorized_amount: unknown }>(
      `insert into participation_days (allocation_id, session_date, opted_in, authorized_amount)
       values ($1, $2, true, $3)
       returning id, session_date, opted_in, authorized_amount`,
      [allocation.id, sessionDate, money(amount).toFixed(2)],
    )
  )[0];
}

export async function listParticipation(userId: string, sessionDate: string) {
  const allocations = await query<{ id: string }>("select id from strategy_allocations where user_id = $1", [userId]);
  const result = [];
  for (const allocation of allocations) {
    const day = (
      await query<{ opted_in: boolean; authorized_amount: unknown }>(
        "select opted_in, authorized_amount from participation_days where allocation_id = $1 and session_date = $2",
        [allocation.id, sessionDate],
      )
    )[0];
    result.push({
      allocation_id: allocation.id,
      session_date: sessionDate,
      opted_in: Boolean(day?.opted_in),
      authorized_amount: day ? String(day.authorized_amount) : null,
      label:
        day?.opted_in
          ? "VOLUNTARY SIMULATED OPT-IN — capital stays in the paper account"
          : "NOT OPTED IN — simulated participation is optional",
    });
  }
  return result;
}

export async function cancelOptIn(userId: string, allocationId: string, sessionDate: string) {
  const allocation = (
    await query<{ id: string; user_id: string }>("select id, user_id from strategy_allocations where id = $1", [allocationId])
  )[0];
  if (!allocation || allocation.user_id !== userId) {
    throw new LedgerError("Allocation not found.");
  }
  const day = (
    await query<{ id: string }>(
      "select id from participation_days where allocation_id = $1 and session_date = $2",
      [allocation.id, sessionDate],
    )
  )[0];
  if (!day) {
    throw new LedgerError("No opt-in exists for that session.");
  }
  return (
    await query<{ id: string; session_date: unknown; opted_in: boolean }>(
      `update participation_days set opted_in = false, cancelled_at = now()
       where id = $1 returning id, session_date, opted_in`,
      [day.id],
    )
  )[0];
}

export async function reconcilePaperAccount(userId: string) {
  const paper = await ensurePaperAccount(userId);
  const ledgerCash = await cashBalance(paper.id);
  const snapshot = (await query<{ cash_usd: unknown }>("select cash_usd from simulated_accounts where user_id = $1", [userId]))[0];
  const portfolio = await portfolioView(userId);
  const breaks: Array<[string, string, string]> = [];
  if (!snapshot || !money(String(snapshot.cash_usd)).eq(ledgerCash)) {
    breaks.push(["cash", snapshot ? String(snapshot.cash_usd) : "null", ledgerCash.toFixed(2)]);
  }
  if (portfolio.cash_usd !== ledgerCash.toFixed(2)) {
    breaks.push(["portfolio_cash", portfolio.cash_usd, ledgerCash.toFixed(2)]);
  }
  const run = (
    await query<{ id: string; status: string; break_count: number }>(
      `insert into reconciliation_runs (paper_account_id, scope, status, break_count)
       values ($1, 'paper', $2, $3) returning id, status, break_count`,
      [paper.id, breaks.length ? "breaks" : "matched", breaks.length],
    )
  )[0];
  for (const [field, internal, source] of breaks) {
    await query(
      "insert into reconciliation_breaks (run_id, field, internal_value, source_value, status) values ($1, $2, $3, $4, 'open')",
      [run.id, field, internal, source],
    );
  }
  return {
    run_id: run.id,
    scope: "paper",
    status: run.status,
    break_count: run.break_count,
    ledger_cash: ledgerCash.toFixed(2),
    label: "SIMULATED RECONCILIATION — paper ledger only",
    live_brokerage: false,
  };
}

const ALLOWED_TRANSITIONS: Record<string, Set<string>> = {
  draft: new Set(["in_validation"]),
  in_validation: new Set(["approved", "draft"]),
  approved: new Set(["paper_eligible"]),
  paper_eligible: new Set(["suspended"]),
  suspended: new Set(["paper_eligible", "retired"]),
};

export async function createDraft(name: string, description: string, rulesRef: string) {
  const existing = await query("select id from strategies where name = $1", [name]);
  if (existing[0]) {
    throw new LedgerError("A strategy with that name already exists.");
  }
  const strategy = (
    await query<{ id: string; name: string; status: string }>(
      "insert into strategies (name, description, status, live_eligible) values ($1, $2, 'draft', false) returning id, name, status",
      [name, description],
    )
  )[0];
  await query("insert into strategy_versions (strategy_id, version, rules_ref) values ($1, 1, $2)", [strategy.id, rulesRef]);
  return strategy;
}

export async function transitionStrategy(strategyId: string, target: string) {
  const strategy = (await query<{ id: string; name: string; status: string }>("select id, name, status from strategies where id = $1", [strategyId]))[0];
  if (!strategy) {
    throw new LedgerError("Strategy not found.");
  }
  if (!ALLOWED_TRANSITIONS[strategy.status]?.has(target)) {
    throw new LedgerError(`Cannot move strategy from ${strategy.status} to ${target}.`);
  }
  return (
    await query<{ id: string; name: string; status: string }>(
      "update strategies set status = $1, live_eligible = false where id = $2 returning id, name, status",
      [target, strategyId],
    )
  )[0];
}

export async function listAllStrategies() {
  const rows = await query<{ id: string; name: string; description: string; status: string }>(
    "select id, name, description, status from strategies order by created_at asc",
  );
  const result = [];
  for (const strategy of rows) {
    const version = (
      await query<{ id: string; rules_ref: string }>(
        "select id, rules_ref from strategy_versions where strategy_id = $1 order by version desc limit 1",
        [strategy.id],
      )
    )[0];
    result.push({
      id: strategy.id,
      name: strategy.name,
      description: strategy.description,
      status: strategy.status,
      live_eligible: false,
      version_id: version?.id ?? null,
      rules_ref: version?.rules_ref ?? "",
      label: "PAPER / STAFF STRATEGY RECORD — live eligibility disabled",
    });
  }
  return result;
}

export async function paperPerformance() {
  const fills = (await query<{ count: string }>("select count(*)::text as count from paper_fills"))[0];
  const orders = (await query<{ count: string }>("select count(*)::text as count from paper_orders"))[0];
  return {
    environment: "simulated",
    label: "PAPER PERFORMANCE — not live results and not a promise of future returns",
    paper_orders: Number(orders?.count ?? 0),
    paper_fills: Number(fills?.count ?? 0),
    live_results: null,
  };
}

export async function participationBlotter() {
  const rows = await query<{
    session_date: unknown;
    opted_in: boolean;
    authorized_amount: unknown;
    allocation_id: string;
  }>("select session_date, opted_in, authorized_amount, allocation_id from participation_days order by session_date desc");
  const blotter = [];
  for (const day of rows) {
    const allocation = (
      await query<{ user_id: string }>("select user_id from strategy_allocations where id = $1", [day.allocation_id])
    )[0];
    const user = allocation
      ? (await query<{ email: string }>("select email from users where id = $1", [allocation.user_id]))[0]
      : null;
    blotter.push({
      session_date: asDateOnly(day.session_date),
      opted_in: day.opted_in,
      authorized_amount: String(day.authorized_amount),
      customer_email: user?.email ?? null,
      label: "SIMULATED PARTICIPATION — not a transfer of customer funds",
    });
  }
  return blotter;
}

export async function riskView() {
  const allocations = await query<{ max_capital: unknown }>("select max_capital from strategy_allocations");
  const total = allocations.reduce((sum, row) => sum.plus(String(row.max_capital)), new Decimal(0));
  const runs = await query<{ id: string; status: string; break_count: number; scope: string }>(
    "select id, status, break_count, scope from reconciliation_runs order by as_of desc limit 20",
  );
  return {
    environment: "simulated",
    label: "SIMULATED RISK VIEW — staff cannot move customer money or place live orders",
    allocation_count: allocations.length,
    allocated_simulated_capital: total.toFixed(),
    live_trading_enabled: false,
    recent_reconciliations: runs,
  };
}

export function simulatedBalance(cash: Decimal) {
  return {
    source: "simulated",
    label: "SIMULATED BALANCE — not a brokerage balance",
    is_brokerage_balance: false,
    cash_usd: cash.toFixed(2),
    currency: "USD",
    account_kind: "simulated",
  };
}

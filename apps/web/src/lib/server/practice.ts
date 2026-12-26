import { query } from "./db";
import {
  allocate,
  cancelOptIn,
  cashBalance,
  ensurePaperAccount,
  LedgerError,
  listPaperStrategies,
  optIn,
  SAMPLE_STRATEGY_NAME,
  submitPaperOrder,
} from "./finance";
import { barOnDate, latestBar, SYNTHETIC_DATA_LABEL } from "./market";
import { Decimal, money } from "./money";

export const PRACTICE_SYMBOL = "SPY";
export const TESTER_PRACTICE_AMOUNT = money("1000.00");
const PRACTICE_JOIN_LABEL =
  "PRACTICE JOIN — you chose to participate today. Simulated capital stays in your own paper account.";
const PRACTICE_PENDING_LABEL =
  "PRACTICE RESULT PENDING — come back later to see this day's simulated result. Not live trading and not real money.";
const PRACTICE_RESULT_LABEL =
  "SIMULATED PRACTICE RESULT — not a live trade, not real money, and not a guaranteed return.";
const PRACTICE_UNUSED_LABEL = "NOT JOINED — your simulated capital was unused for this sample session.";

function buyOrderId(sessionDate: string) {
  return `practice-${sessionDate}-buy`;
}

function sellOrderId(sessionDate: string) {
  return `practice-${sessionDate}-sell`;
}

function cancelOrderId(sessionDate: string) {
  return `practice-${sessionDate}-cancel`;
}

async function paperFill(paperAccountId: string, clientOrderId: string) {
  const order = (
    await query<{ id: string; quantity: unknown }>(
      "select id, quantity from paper_orders where paper_account_id = $1 and client_order_id = $2",
      [paperAccountId, clientOrderId],
    )
  )[0];
  if (!order) {
    return null;
  }
  const fill = (
    await query<{ quantity: unknown; price: unknown }>(
      "select quantity, price from paper_fills where paper_order_id = $1",
      [order.id],
    )
  )[0];
  return fill ?? null;
}

async function sessionBar(sessionDate: string) {
  const bar = await barOnDate(PRACTICE_SYMBOL, sessionDate);
  if (!bar) {
    throw new LedgerError("No synthetic bar is available for that sample session.");
  }
  return bar;
}

async function allocationForUser(userId: string) {
  return (
    await query<{ id: string; max_capital: unknown }>(
      "select id, max_capital from strategy_allocations where user_id = $1 and status = 'active' order by created_at desc limit 1",
      [userId],
    )
  )[0];
}

async function participationDay(allocationId: string, sessionDate: string) {
  return (
    await query<{ opted_in: boolean; authorized_amount: unknown }>(
      "select opted_in, authorized_amount from participation_days where allocation_id = $1 and session_date = $2",
      [allocationId, sessionDate],
    )
  )[0];
}

function practiceAmount(cash: Decimal) {
  const amount = Decimal.min(TESTER_PRACTICE_AMOUNT, cash);
  if (amount.lte(0)) {
    throw new LedgerError("No simulated cash is available for a practice trade.");
  }
  return money(amount);
}

function quantityFor(amount: Decimal, price: Decimal) {
  const quantity = amount.div(price).toDecimalPlaces(4, Decimal.ROUND_DOWN);
  if (quantity.lte(0)) {
    throw new LedgerError("Practice amount is too small for the synthetic sample price.");
  }
  return quantity;
}

export async function latestSampleSession() {
  const bar = await latestBar(PRACTICE_SYMBOL);
  if (!bar) {
    throw new LedgerError("No synthetic sample session is available.");
  }
  return bar.session_date;
}

export async function practiceSessionView() {
  const sessionDate = await latestSampleSession();
  return {
    session_date: sessionDate,
    symbol: PRACTICE_SYMBOL,
    practice_amount: TESTER_PRACTICE_AMOUNT.toFixed(2),
    label: "SAMPLE PRACTICE SESSION — synthetic data, not live trading",
    disclaimer:
      "Tester practice amount is a disclosed sample size, not an approved minimum or maximum. Each person keeps their own simulated balance. Funds are not pooled.",
    live_trading_enabled: false,
    environment: "simulated",
    market_data_label: SYNTHETIC_DATA_LABEL,
  };
}

export async function practiceStatus(userId: string, sessionDate: string) {
  const paper = await ensurePaperAccount(userId);
  const allocation = await allocationForUser(userId);
  const day = allocation ? await participationDay(allocation.id, sessionDate) : undefined;
  const buy = await paperFill(paper.id, buyOrderId(sessionDate));
  const sell = await paperFill(paper.id, sellOrderId(sessionDate));
  const cancelled = await paperFill(paper.id, cancelOrderId(sessionDate));
  const cash = await cashBalance(paper.id);
  const joined = Boolean(day?.opted_in && buy && !cancelled);
  let result = null;
  let status = "not_joined";
  let label = PRACTICE_UNUSED_LABEL;
  if (cancelled || (day && !day.opted_in)) {
    status = "cancelled";
    label = "PRACTICE JOIN CANCELLED — simulated capital stayed in your own paper account.";
  } else if (sell && buy) {
    const buyNotional = money(new Decimal(String(buy.quantity)).mul(String(buy.price)));
    const sellNotional = money(new Decimal(String(sell.quantity)).mul(String(sell.price)));
    status = "settled";
    label = PRACTICE_RESULT_LABEL;
    result = {
      symbol: PRACTICE_SYMBOL,
      quantity: String(buy.quantity),
      entry_price: String(buy.price),
      exit_price: String(sell.price),
      practice_pnl: sellNotional.minus(buyNotional).toFixed(2),
      label: PRACTICE_RESULT_LABEL,
      market_data_label: SYNTHETIC_DATA_LABEL,
    };
  } else if (joined) {
    status = "pending";
    label = PRACTICE_PENDING_LABEL;
  }
  return {
    session_date: sessionDate,
    symbol: PRACTICE_SYMBOL,
    joined: joined || status === "settled",
    status,
    authorized_amount: day ? String(day.authorized_amount) : null,
    practice_amount: TESTER_PRACTICE_AMOUNT.toFixed(2),
    cash_usd: cash.toFixed(2),
    allocation_id: allocation?.id ?? null,
    result,
    label,
    join_label: PRACTICE_JOIN_LABEL,
    environment: "simulated",
    live_trading_enabled: false,
    pooled: false,
    disclaimer:
      "Each person keeps their own simulated practice balance. This is not a company main account, not a live order, and not real money. No guaranteed returns.",
    strategy_name: SAMPLE_STRATEGY_NAME,
  };
}

export async function joinPracticeTrade(userId: string, sessionDate: string) {
  const paper = await ensurePaperAccount(userId);
  const bar = await sessionBar(sessionDate);
  const existingBuy = await paperFill(paper.id, buyOrderId(sessionDate));
  const existingSell = await paperFill(paper.id, sellOrderId(sessionDate));
  if (existingSell) {
    throw new LedgerError("This sample session already has a practice result.");
  }
  if (existingBuy) {
    return practiceStatus(userId, sessionDate);
  }
  const strategies = await listPaperStrategies();
  const versionId = strategies[0]?.version_id;
  if (!versionId) {
    throw new LedgerError("No paper-eligible strategy is published.");
  }
  const cash = await cashBalance(paper.id);
  const amount = practiceAmount(cash);
  let allocation = await allocationForUser(userId);
  if (!allocation || new Decimal(String(allocation.max_capital)).lt(amount)) {
    allocation = await allocate(userId, versionId, amount, new Decimal("0.01"));
  }
  const authorized = Decimal.min(amount, new Decimal(String(allocation.max_capital)));
  await optIn(userId, allocation.id, sessionDate, authorized);
  const quantity = quantityFor(authorized, new Decimal(bar.open));
  await submitPaperOrder(
    userId,
    buyOrderId(sessionDate),
    PRACTICE_SYMBOL,
    "buy",
    quantity,
    new Decimal(bar.open),
    "synthetic_session_open",
  );
  return practiceStatus(userId, sessionDate);
}

export async function settlePracticeResult(userId: string, sessionDate: string) {
  const paper = await ensurePaperAccount(userId);
  const buy = await paperFill(paper.id, buyOrderId(sessionDate));
  const sell = await paperFill(paper.id, sellOrderId(sessionDate));
  const cancelled = await paperFill(paper.id, cancelOrderId(sessionDate));
  if (!buy) {
    return practiceStatus(userId, sessionDate);
  }
  if (!sell && !cancelled) {
    const bar = await sessionBar(sessionDate);
    await submitPaperOrder(
      userId,
      sellOrderId(sessionDate),
      PRACTICE_SYMBOL,
      "sell",
      new Decimal(String(buy.quantity)),
      new Decimal(bar.close),
      "synthetic_session_close",
    );
  }
  return practiceStatus(userId, sessionDate);
}

export async function cancelPracticeJoin(userId: string, allocationId: string, sessionDate: string) {
  const paper = await ensurePaperAccount(userId);
  if (await paperFill(paper.id, sellOrderId(sessionDate))) {
    throw new LedgerError("The practice result is already recorded. Cancel is closed for this sample session.");
  }
  const buy = await paperFill(paper.id, buyOrderId(sessionDate));
  const cancelled = await paperFill(paper.id, cancelOrderId(sessionDate));
  if (buy && !cancelled) {
    await submitPaperOrder(
      userId,
      cancelOrderId(sessionDate),
      PRACTICE_SYMBOL,
      "sell",
      new Decimal(String(buy.quantity)),
      new Decimal(String(buy.price)),
      "synthetic_session_open",
    );
  }
  return cancelOptIn(userId, allocationId, sessionDate);
}

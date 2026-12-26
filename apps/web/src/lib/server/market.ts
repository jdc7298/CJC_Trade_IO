import { createHash } from "node:crypto";
import { asDateOnly, query, type QueryFn } from "./db";
import { Decimal, px } from "./money";

export const SYNTHETIC_DATA_LABEL = "SYNTHETIC — not live market data";
export const SYNTHETIC_DATA_DETAIL =
  "Development sample series generated locally. Not licensed customer-display market data, not a live quote, and not a paid market-data feed.";
export const UNAVAILABLE_QUOTE_LABEL = "UNAVAILABLE — not live market data";

export const SAMPLE_UNIVERSE = [
  { symbol: "SPY", name: "SPDR S&P 500 ETF Trust (sample)", asset_class: "us_etf" },
  { symbol: "QQQ", name: "Invesco QQQ Trust (sample)", asset_class: "us_etf" },
  { symbol: "IWM", name: "iShares Russell 2000 ETF (sample)", asset_class: "us_etf" },
  { symbol: "DIA", name: "SPDR Dow Jones Industrial Average ETF (sample)", asset_class: "us_etf" },
  { symbol: "AAPL", name: "Apple Inc. (sample)", asset_class: "us_equity" },
  { symbol: "MSFT", name: "Microsoft Corporation (sample)", asset_class: "us_equity" },
  { symbol: "NVDA", name: "NVIDIA Corporation (sample)", asset_class: "us_equity" },
  { symbol: "AMZN", name: "Amazon.com, Inc. (sample)", asset_class: "us_equity" },
  { symbol: "GOOGL", name: "Alphabet Inc. (sample)", asset_class: "us_equity" },
  { symbol: "JPM", name: "JPMorgan Chase & Co. (sample)", asset_class: "us_equity" },
] as const;

const START_PRICES: Record<string, string> = {
  SPY: "520.00",
  QQQ: "450.00",
  IWM: "210.00",
  DIA: "390.00",
  AAPL: "190.00",
  MSFT: "410.00",
  NVDA: "120.00",
  AMZN: "180.00",
  GOOGL: "165.00",
  JPM: "200.00",
};

const SYNTHETIC_END = "2026-12-23";
const SYNTHETIC_SESSIONS = 180;

export class MarketDataValidationError extends Error {}

export function validateSymbol(symbol: string): string {
  const cleaned = symbol.trim().toUpperCase();
  if (!cleaned || !cleaned.replace(".", "").match(/^[A-Z0-9]+$/) || cleaned.length > 16) {
    throw new MarketDataValidationError("Symbol is invalid.");
  }
  return cleaned;
}

function unitInterval(symbol: string, session: string, salt: string): Decimal {
  const digest = createHash("sha256").update(`${symbol}:${session}:${salt}`).digest("hex");
  return new Decimal(parseInt(digest.slice(0, 8), 16)).div(new Decimal("4294967295"));
}

function sessionDates(end = SYNTHETIC_END, count = SYNTHETIC_SESSIONS): string[] {
  const days: string[] = [];
  const cursor = new Date(`${end}T00:00:00Z`);
  while (days.length < count) {
    const weekday = cursor.getUTCDay();
    if (weekday !== 0 && weekday !== 6) {
      days.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return days.reverse();
}

export type GeneratedBar = {
  session_date: string;
  open: string;
  high: string;
  low: string;
  close: string;
  volume: number;
};

export function generateSymbolBars(symbol: string): GeneratedBar[] {
  let price = new Decimal(START_PRICES[symbol] ?? "100.00");
  const bars: GeneratedBar[] = [];
  for (const session of sessionDates()) {
    const drift = unitInterval(symbol, session, "drift").minus("0.48").mul("0.02");
    const shock = unitInterval(symbol, session, "shock").minus("0.5").mul("0.015");
    const openPx = price;
    const closePx = Decimal.max(new Decimal("1.00"), price.mul(new Decimal("1").plus(drift).plus(shock)));
    const wick = unitInterval(symbol, session, "wick").mul("0.008");
    const highPx = Decimal.max(openPx, closePx).mul(new Decimal("1").plus(wick));
    const lowPx = Decimal.min(openPx, closePx).mul(new Decimal("1").minus(wick));
    const volume = 1_000_000 + unitInterval(symbol, session, "vol").mul("8000000").toDecimalPlaces(0, Decimal.ROUND_DOWN).toNumber();
    bars.push({
      session_date: session,
      open: px(openPx).toFixed(6),
      high: px(highPx).toFixed(6),
      low: px(lowPx).toFixed(6),
      close: px(closePx).toFixed(6),
      volume,
    });
    price = px(closePx);
  }
  return bars;
}

export async function ingestSyntheticBars(): Promise<void> {
  for (const item of SAMPLE_UNIVERSE) {
    const existing = await query<{ id: string }>("select id from instruments where symbol = $1", [item.symbol]);
    if (existing.length === 0) {
      await query(
        "insert into instruments (symbol, name, asset_class, status) values ($1, $2, $3, 'active')",
        [item.symbol, item.name, item.asset_class],
      );
    }
  }
  const instruments = await query<{ id: string; symbol: string }>("select id, symbol from instruments");
  const bySymbol = new Map(instruments.map((row) => [row.symbol, row.id]));
  for (const item of SAMPLE_UNIVERSE) {
    const instrumentId = bySymbol.get(item.symbol);
    if (!instrumentId) {
      continue;
    }
    const existingDates = new Set(
      (
        await query<{ session_date: unknown }>(
          "select session_date from market_bars where instrument_id = $1 and timeframe = '1d'",
          [instrumentId],
        )
      ).map((row) => asDateOnly(row.session_date)),
    );
    for (const bar of generateSymbolBars(item.symbol)) {
      if (existingDates.has(bar.session_date)) {
        continue;
      }
      await query(
        `insert into market_bars
          (instrument_id, timeframe, session_date, open, high, low, close, volume, source, is_mock, label)
         values ($1, '1d', $2, $3, $4, $5, $6, $7, 'synthetic', true, $8)`,
        [instrumentId, bar.session_date, bar.open, bar.high, bar.low, bar.close, bar.volume, SYNTHETIC_DATA_LABEL],
      );
    }
  }
}

export async function listInstruments() {
  return query<{ symbol: string; name: string; asset_class: string; status: string }>(
    "select symbol, name, asset_class, status from instruments order by symbol asc",
  );
}

export async function getInstrument(symbol: string, q: QueryFn = query) {
  const rows = await q<{ id: string; symbol: string }>("select id, symbol from instruments where symbol = $1", [
    validateSymbol(symbol),
  ]);
  return rows[0] ?? null;
}

export async function listBars(symbol: string, limit = 180, q: QueryFn = query) {
  const instrument = await getInstrument(symbol, q);
  if (!instrument) {
    return [];
  }
  const rows = await q<{
    session_date: unknown;
    open: unknown;
    high: unknown;
    low: unknown;
    close: unknown;
    volume: number;
    source: string;
    is_mock: boolean;
    label: string;
  }>(
    `select session_date, open, high, low, close, volume, source, is_mock, label
     from market_bars
     where instrument_id = $1 and timeframe = '1d'
     order by session_date desc
     limit $2`,
    [instrument.id, limit],
  );
  return rows.reverse().map((row) => ({
    session_date: asDateOnly(row.session_date),
    open: String(row.open),
    high: String(row.high),
    low: String(row.low),
    close: String(row.close),
    volume: Number(row.volume),
    source: row.source,
    is_mock: Boolean(row.is_mock),
    label: row.label,
    is_live_market_data: false,
  }));
}

export async function latestBar(symbol: string, q: QueryFn = query) {
  const bars = await listBars(symbol, 1, q);
  return bars.at(-1) ?? null;
}

export async function barOnDate(symbol: string, sessionDate: string, q: QueryFn = query) {
  const instrument = await getInstrument(symbol, q);
  if (!instrument) {
    return null;
  }
  const row = (
    await q<{
      session_date: unknown;
      open: unknown;
      high: unknown;
      low: unknown;
      close: unknown;
      volume: number;
      source: string;
      is_mock: boolean;
      label: string;
    }>(
      `select session_date, open, high, low, close, volume, source, is_mock, label
       from market_bars
       where instrument_id = $1 and timeframe = '1d' and session_date = $2`,
      [instrument.id, sessionDate],
    )
  )[0];
  if (!row) {
    return null;
  }
  return {
    session_date: asDateOnly(row.session_date),
    open: String(row.open),
    high: String(row.high),
    low: String(row.low),
    close: String(row.close),
    volume: Number(row.volume),
    source: row.source,
    is_mock: Boolean(row.is_mock),
    label: row.label,
    is_live_market_data: false,
  };
}

export async function closesFor(symbol: string): Promise<Decimal[]> {
  return (await listBars(symbol)).map((bar) => new Decimal(bar.close));
}

function lastValue(series: Array<Decimal | null>): string | null {
  for (let index = series.length - 1; index >= 0; index -= 1) {
    if (series[index] !== null) {
      return series[index]!.toFixed(6);
    }
  }
  return null;
}

function sma(values: Decimal[], period: number): Array<Decimal | null> {
  return values.map((_, index) => {
    if (index + 1 < period) {
      return null;
    }
    const window = values.slice(index + 1 - period, index + 1);
    return window.reduce((sum, value) => sum.plus(value), new Decimal(0)).div(period).toDecimalPlaces(6);
  });
}

function ema(values: Decimal[], period: number): Array<Decimal | null> {
  const out: Array<Decimal | null> = Array(values.length).fill(null);
  if (values.length < period) {
    return out;
  }
  const multiplier = new Decimal(2).div(period + 1);
  let prev = values.slice(0, period).reduce((sum, value) => sum.plus(value), new Decimal(0)).div(period);
  out[period - 1] = prev.toDecimalPlaces(6);
  for (let index = period; index < values.length; index += 1) {
    prev = values[index].minus(prev).mul(multiplier).plus(prev);
    out[index] = prev.toDecimalPlaces(6);
  }
  return out;
}

function rsi(values: Decimal[], period = 14): Array<Decimal | null> {
  const out: Array<Decimal | null> = Array(values.length).fill(null);
  if (values.length <= period) {
    return out;
  }
  let gains = new Decimal(0);
  let losses = new Decimal(0);
  for (let index = 1; index <= period; index += 1) {
    const change = values[index].minus(values[index - 1]);
    if (change.gte(0)) {
      gains = gains.plus(change);
    } else {
      losses = losses.minus(change);
    }
  }
  let avgGain = gains.div(period);
  let avgLoss = losses.div(period);
  const fromAvgs = (gain: Decimal, loss: Decimal) => {
    if (loss.eq(0)) {
      return new Decimal(100);
    }
    const rs = gain.div(loss);
    return new Decimal(100).minus(new Decimal(100).div(new Decimal(1).plus(rs))).toDecimalPlaces(6);
  };
  out[period] = fromAvgs(avgGain, avgLoss);
  for (let index = period + 1; index < values.length; index += 1) {
    const change = values[index].minus(values[index - 1]);
    const gain = change.gt(0) ? change : new Decimal(0);
    const loss = change.lt(0) ? change.neg() : new Decimal(0);
    avgGain = avgGain.mul(period - 1).plus(gain).div(period);
    avgLoss = avgLoss.mul(period - 1).plus(loss).div(period);
    out[index] = fromAvgs(avgGain, avgLoss);
  }
  return out;
}

function macd(values: Decimal[]) {
  const fast = ema(values, 12);
  const slow = ema(values, 26);
  const line = fast.map((left, index) => (left === null || slow[index] === null ? null : left.minus(slow[index]!).toDecimalPlaces(6)));
  const firstReady = line.findIndex((value) => value !== null);
  const signal: Array<Decimal | null> = Array(values.length).fill(null);
  const hist: Array<Decimal | null> = Array(values.length).fill(null);
  if (firstReady >= 0) {
    const usable = line.slice(firstReady).map((value) => value ?? new Decimal(0));
    const tail = ema(usable, 9);
    tail.forEach((value, offset) => {
      const idx = firstReady + offset;
      if (line[idx] === null || value === null) {
        return;
      }
      signal[idx] = value;
      hist[idx] = line[idx]!.minus(value).toDecimalPlaces(6);
    });
  }
  return { macd: line, signal, histogram: hist };
}

export function latestIndicatorSnapshot(closes: Decimal[]) {
  const macdValues = macd(closes);
  return {
    sma_20: lastValue(sma(closes, 20)),
    sma_50: lastValue(sma(closes, 50)),
    ema_12: lastValue(ema(closes, 12)),
    ema_26: lastValue(ema(closes, 26)),
    rsi_14: lastValue(rsi(closes, 14)),
    macd: lastValue(macdValues.macd),
    macd_signal: lastValue(macdValues.signal),
    macd_histogram: lastValue(macdValues.histogram),
    available: closes.length >= 50,
  };
}

export function technicalSummary(symbol: string, closes: Decimal[]) {
  const snapshot = latestIndicatorSnapshot(closes);
  const last = closes.length ? closes[closes.length - 1].toFixed() : null;
  let trend = "unavailable";
  let rsiState = "unavailable";
  if (snapshot.sma_20 && snapshot.sma_50 && last) {
    const sma20 = new Decimal(snapshot.sma_20);
    const sma50 = new Decimal(snapshot.sma_50);
    trend = sma20.gt(sma50) ? "sma20_above_sma50" : sma20.lt(sma50) ? "sma20_below_sma50" : "sma20_equal_sma50";
  }
  const rsiSeries = rsi(closes, 14);
  const lastRsi = [...rsiSeries].reverse().find((value) => value !== null) ?? null;
  if (lastRsi) {
    rsiState = lastRsi.gte(70) ? "elevated" : lastRsi.lte(30) ? "depressed" : "mid_range";
  }
  return {
    symbol,
    label: SYNTHETIC_DATA_LABEL,
    is_live_market_data: false,
    source: "deterministic",
    last_close: last,
    trend,
    rsi_state: rsiState,
    indicators: snapshot,
    bars_used: closes.length,
    sma_20_available: sma(closes, 20).at(-1) !== null,
    disclaimer:
      "Technical labels are calculated from synthetic sample bars. They are not advice and not live market analysis.",
  };
}

export async function quoteFor(symbol: string) {
  let cleaned = symbol.toUpperCase();
  try {
    cleaned = validateSymbol(symbol);
  } catch {
    cleaned = symbol.toUpperCase();
  }
  const bar = await latestBar(cleaned).catch(() => null);
  if (!bar) {
    return {
      source: "unavailable",
      label: UNAVAILABLE_QUOTE_LABEL,
      is_live_market_data: false,
      symbol: cleaned,
      last: null,
    };
  }
  return {
    source: "synthetic",
    label: SYNTHETIC_DATA_LABEL,
    is_live_market_data: false,
    symbol: cleaned,
    last: String(bar.close),
    as_of: bar.session_date,
    is_mock: true,
  };
}

export function providerStatuses(aiProvider: "stub" | "local_mock") {
  return [
    {
      name: "brokerage",
      mode: "stub",
      connected: false,
      live: false,
      label: "STUB — no brokerage provider is connected",
      detail:
        "Phase 1 uses a local stub. Live brokerage, deposits, and withdrawals are disabled. Simulated balances are labeled and are not brokerage balances.",
    },
    {
      name: "market_data",
      mode: "synthetic",
      connected: true,
      live: false,
      label: SYNTHETIC_DATA_LABEL,
      detail: SYNTHETIC_DATA_DETAIL,
    },
    aiProvider === "local_mock"
      ? {
          name: "ai",
          mode: "local_mock",
          connected: true,
          live: false,
          label: "LOCAL MOCK — not a paid AI provider",
          detail: "The mock restates recorded figures only and cannot invent prices, balances, or performance.",
        }
      : {
          name: "ai",
          mode: "stub",
          connected: false,
          live: false,
          label: "UNAVAILABLE — no AI provider is configured",
          detail: "The stub does not call a paid model API and does not invent research.",
        },
  ];
}

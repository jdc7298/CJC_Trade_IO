"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api, IndicatorSnapshot, MarketOverview, TechnicalAnalysis } from "@/lib/api";

export default function ResearchPage() {
  const [overview, setOverview] = useState<MarketOverview | null>(null);
  const [analysis, setAnalysis] = useState<TechnicalAnalysis | null>(null);
  const [indicators, setIndicators] = useState<IndicatorSnapshot | null>(null);
  const [symbol, setSymbol] = useState("SPY");
  const [error, setError] = useState<string | null>(null);

  async function load(nextSymbol: string) {
    try {
      const [overviewValue, analysisValue, indicatorValue] = await Promise.all([
        api.marketOverview(),
        api.analysis(nextSymbol),
        api.indicators(nextSymbol),
      ]);
      setOverview(overviewValue);
      setAnalysis(analysisValue);
      setIndicators(indicatorValue);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load research");
    }
  }

  useEffect(() => {
    void load(symbol);
  }, [symbol]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Research</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Deterministic analysis of synthetic sample bars. This is not live research and not advice.
          </p>
        </div>
        {error ? <p className="text-[var(--danger)]">{error}</p> : null}
        {overview ? <p className="text-sm text-[var(--warn)]">{overview.label}</p> : null}
        <div className="flex flex-wrap gap-2">
          {overview?.instruments.map((instrument) => (
            <button
              className={`rounded border px-3 py-1 text-sm ${
                symbol === instrument.symbol ? "border-[var(--accent)]" : "border-[var(--line)]"
              }`}
              key={instrument.symbol}
              onClick={() => setSymbol(instrument.symbol)}
              type="button"
            >
              {instrument.symbol} {instrument.quote.last ?? "—"}
            </button>
          ))}
        </div>
        {analysis ? (
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
            <h3 className="font-semibold">{analysis.symbol} technical summary</h3>
            <p className="mt-2 text-sm text-[var(--warn)]">{analysis.label}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Last synthetic close {analysis.last_close} · trend {analysis.trend} · RSI {analysis.rsi_state}
            </p>
            <p className="mt-2 text-sm text-[var(--muted)]">{analysis.disclaimer}</p>
          </section>
        ) : null}
        {indicators ? (
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
            <h3 className="font-semibold">Indicators</h3>
            <dl className="mt-3 grid gap-2 text-sm text-[var(--muted)] sm:grid-cols-2">
              <div>SMA 20: {indicators.sma_20 ?? "unavailable"}</div>
              <div>SMA 50: {indicators.sma_50 ?? "unavailable"}</div>
              <div>RSI 14: {indicators.rsi_14 ?? "unavailable"}</div>
              <div>MACD: {indicators.macd ?? "unavailable"}</div>
            </dl>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}

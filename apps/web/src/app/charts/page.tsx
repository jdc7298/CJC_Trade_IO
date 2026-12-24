"use client";

import { useEffect, useRef, useState } from "react";
import { CandlestickSeries, ColorType, createChart } from "lightweight-charts";
import { AppShell } from "@/components/AppShell";
import { api, MarketBar } from "@/lib/api";

export default function ChartsPage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [symbol, setSymbol] = useState("SPY");
  const [bars, setBars] = useState<MarketBar[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .bars(symbol)
      .then(setBars)
      .catch((err: Error) => setError(err.message));
  }, [symbol]);

  useEffect(() => {
    if (!containerRef.current || bars.length === 0) {
      return;
    }
    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#121a2b" },
        textColor: "#e8eef8",
      },
      grid: {
        vertLines: { color: "#243049" },
        horzLines: { color: "#243049" },
      },
      width: containerRef.current.clientWidth,
      height: 360,
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#3dd6c6",
      downColor: "#f07178",
      borderVisible: false,
      wickUpColor: "#3dd6c6",
      wickDownColor: "#f07178",
    });
    series.setData(
      bars.map((bar) => ({
        time: bar.session_date,
        open: Number(bar.open),
        high: Number(bar.high),
        low: Number(bar.low),
        close: Number(bar.close),
      })),
    );
    chart.timeScale().fitContent();
    const onResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      chart.remove();
    };
  }, [bars]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Charts</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Candles use synthetic sample bars labeled as not live market data. Charting uses
            TradingView Lightweight Charts under Apache 2.0, with attribution to{" "}
            <a className="text-[var(--accent)]" href="https://www.tradingview.com/" rel="noreferrer" target="_blank">
              TradingView
            </a>
            .
          </p>
        </div>
        {error ? <p className="text-[var(--danger)]">{error}</p> : null}
        <div className="flex gap-2">
          {["SPY", "QQQ", "AAPL", "MSFT"].map((item) => (
            <button
              className={`rounded border px-3 py-1 text-sm ${
                symbol === item ? "border-[var(--accent)]" : "border-[var(--line)]"
              }`}
              key={item}
              onClick={() => setSymbol(item)}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
        {bars[0] ? <p className="text-sm text-[var(--warn)]">{bars[0].label}</p> : null}
        <div className="overflow-hidden rounded-xl border border-[var(--line)]" ref={containerRef} />
      </div>
    </AppShell>
  );
}

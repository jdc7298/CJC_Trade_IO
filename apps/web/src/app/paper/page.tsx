"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api, PaperOrderResult, PortfolioView } from "@/lib/api";

export default function PaperPage() {
  const [portfolio, setPortfolio] = useState<PortfolioView | null>(null);
  const [symbol, setSymbol] = useState("SPY");
  const [quantity, setQuantity] = useState("1");
  const [side, setSide] = useState("buy");
  const [lastOrder, setLastOrder] = useState<PaperOrderResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setPortfolio(await api.portfolio());
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      const order = await api.paperOrder({
        client_order_id: `web-${Date.now()}`,
        symbol,
        side,
        quantity,
      });
      setLastOrder(order);
      setError(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Paper order failed");
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Paper trading</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Paper orders fill at the latest synthetic mark. They are not live brokerage orders. This
            is not live trading and not real money.
          </p>
        </div>
        {error ? <p className="text-[var(--danger)]">{error}</p> : null}
        {portfolio ? (
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
            <p className="text-sm text-[var(--warn)]">{portfolio.label}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Simulated cash {portfolio.cash_usd} · equity {portfolio.equity}
            </p>
            <ul className="mt-3 space-y-1 text-sm text-[var(--muted)]">
              {portfolio.positions.map((position) => (
                <li key={position.symbol}>
                  {position.symbol} qty {position.quantity} · mark {position.mark ?? "unavailable"} ·{" "}
                  {position.mark_label}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <form className="flex flex-wrap gap-3" onSubmit={onSubmit}>
          <input
            className="rounded border border-[var(--line)] bg-[#0b1220] px-3 py-2"
            value={symbol}
            onChange={(event) => setSymbol(event.target.value.toUpperCase())}
          />
          <select
            className="rounded border border-[var(--line)] bg-[#0b1220] px-3 py-2"
            value={side}
            onChange={(event) => setSide(event.target.value)}
          >
            <option value="buy">Buy</option>
            <option value="sell">Sell</option>
          </select>
          <input
            className="rounded border border-[var(--line)] bg-[#0b1220] px-3 py-2"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
          <button className="rounded bg-[var(--accent)] px-4 py-2 font-medium text-[#06221f]" type="submit">
            Submit paper order
          </button>
        </form>
        {lastOrder ? (
          <p className="text-sm text-[var(--warn)]">
            {lastOrder.label}: {lastOrder.side} {lastOrder.quantity} {lastOrder.symbol} @ {lastOrder.fill_price}
          </p>
        ) : null}
      </div>
    </AppShell>
  );
}

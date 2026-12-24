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
          <section className="card">
            <p className="text-sm text-[var(--warn)] wrap-text">{portfolio.label}</p>
            <p className="mt-2 text-sm text-[var(--muted)] wrap-text">
              Simulated cash {portfolio.cash_usd} · equity {portfolio.equity}
            </p>
            <ul className="mt-3 space-y-1 text-sm text-[var(--muted)]">
              {portfolio.positions.map((position) => (
                <li className="wrap-text" key={position.symbol}>
                  {position.symbol} qty {position.quantity} · mark {position.mark ?? "unavailable"} ·{" "}
                  {position.mark_label}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={onSubmit}>
          <input
            className="field"
            value={symbol}
            onChange={(event) => setSymbol(event.target.value.toUpperCase())}
          />
          <select
            className="field"
            value={side}
            onChange={(event) => setSide(event.target.value)}
          >
            <option value="buy">Buy</option>
            <option value="sell">Sell</option>
          </select>
          <input
            className="field"
            inputMode="decimal"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
          <button className="btn btn-primary w-full" type="submit">
            Submit paper order
          </button>
        </form>
        {lastOrder ? (
          <p className="text-sm text-[var(--warn)] wrap-text">
            {lastOrder.label}: {lastOrder.side} {lastOrder.quantity} {lastOrder.symbol} @ {lastOrder.fill_price}
          </p>
        ) : null}
      </div>
    </AppShell>
  );
}

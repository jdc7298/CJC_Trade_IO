"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { AccountOverview, api, MarketQuote, PortfolioView, ProviderStatus } from "@/lib/api";

export default function DashboardPage() {
  const [account, setAccount] = useState<AccountOverview | null>(null);
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [quote, setQuote] = useState<MarketQuote | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.account(), api.providers(), api.quote("SPY"), api.portfolio()])
      .then(([accountValue, providerValue, quoteValue, portfolioValue]) => {
        setAccount(accountValue);
        setProviders(providerValue);
        setQuote(quoteValue);
        setPortfolio(portfolioValue);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Dashboard</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Simulated account, labeled sample market data, and paper portfolio. Nothing here is a
            live brokerage balance or a live market quote.
          </p>
        </div>
        {error ? <p className="text-[var(--danger)]">{error}</p> : null}
        {account ? (
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--warn)]">
              {account.balance.label}
            </p>
            <p className="mt-3 text-3xl font-semibold">
              {account.balance.cash_usd ?? "—"} {account.balance.currency}
            </p>
            <dl className="mt-4 grid gap-2 text-sm text-[var(--muted)] sm:grid-cols-2">
              <div>Source: {account.balance.source}</div>
              <div>Brokerage balance: {account.balance.is_brokerage_balance ? "yes" : "no"}</div>
              <div>Brokerage connected: {account.brokerage_connected ? "yes" : "no"}</div>
              <div>Live trading: {account.live_trading_enabled ? "enabled" : "disabled"}</div>
            </dl>
          </section>
        ) : null}
        {portfolio ? (
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
            <p className="text-sm text-[var(--warn)]">{portfolio.label}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Simulated equity {portfolio.equity} · unrealized P&amp;L {portfolio.unrealized_pnl} ·
              realized P&amp;L {portfolio.realized_pnl}
            </p>
          </section>
        ) : null}
        {quote ? (
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
            <h3 className="font-semibold">Market data</h3>
            <p className="mt-2 text-sm text-[var(--warn)]">{quote.label}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {quote.symbol}: {quote.last ?? "no price"} · live={String(quote.is_live_market_data)}
              {quote.as_of ? ` · as of ${quote.as_of}` : ""}
            </p>
          </section>
        ) : null}
        <section className="grid gap-4 md:grid-cols-3">
          {providers.map((provider) => (
            <article
              className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5"
              key={provider.name}
            >
              <h3 className="font-semibold capitalize">{provider.name.replace("_", " ")}</h3>
              <p className="mt-2 text-sm text-[var(--warn)]">{provider.label}</p>
              <p className="mt-2 text-sm text-[var(--muted)]">{provider.detail}</p>
            </article>
          ))}
        </section>
      </div>
    </AppShell>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { AccountOverview, api, MarketQuote, PaperActivity, PortfolioView } from "@/lib/api";
import { formatChicagoTime } from "@/lib/format";

export default function DashboardPage() {
  const [account, setAccount] = useState<AccountOverview | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioView | null>(null);
  const [activity, setActivity] = useState<PaperActivity | null>(null);
  const [quote, setQuote] = useState<MarketQuote | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.account(), api.portfolio(), api.paperActivity(), api.quote("SPY")])
      .then(([accountValue, portfolioValue, activityValue, quoteValue]) => {
        setAccount(accountValue);
        setPortfolio(portfolioValue);
        setActivity(activityValue);
        setQuote(quoteValue);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Dashboard</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Tester view of labeled paper balances and synthetic sample prices. This is not live
            trading and not real money.
          </p>
        </div>
        {error ? <p className="text-[var(--danger)]">{error}</p> : null}
        {account ? (
          <section className="card">
            <p className="text-xs uppercase tracking-[0.12em] text-[var(--warn)] wrap-text">
              {account.balance.label}
            </p>
            <p className="mt-3 text-3xl font-semibold wrap-text">
              {account.balance.cash_usd ?? "—"} {account.balance.currency}
            </p>
            <dl className="mt-4 grid gap-2 text-sm text-[var(--muted)] sm:grid-cols-2">
              <div>Source: {account.balance.source}</div>
              <div>Brokerage balance: {account.balance.is_brokerage_balance ? "yes" : "no"}</div>
              <div>Brokerage connected: {account.brokerage_connected ? "yes" : "no"}</div>
              <div>Live trading: {account.live_trading_enabled ? "enabled" : "disabled"}</div>
            </dl>
            {portfolio ? (
              <p className="mt-3 text-sm text-[var(--muted)] wrap-text">
                {portfolio.label}: simulated cash {portfolio.cash_usd} · equity {portfolio.equity}
              </p>
            ) : null}
          </section>
        ) : null}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link className="card block min-h-28" href="/daily">
            <h3 className="font-semibold">Daily opt-in</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Voluntary simulated participation. Capital stays in the paper account.
            </p>
          </Link>
          <Link className="card block min-h-28" href="/account">
            <h3 className="font-semibold">History</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Simulated deposits, withdrawals, and paper activity.
            </p>
          </Link>
          <Link className="card block min-h-28 sm:col-span-2 lg:col-span-1" href="/paper">
            <h3 className="font-semibold">Paper trading</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Paper orders fill at synthetic marks. They are not live orders.
            </p>
          </Link>
        </section>
        {quote ? (
          <section className="card">
            <h3 className="font-semibold">Sample market data</h3>
            <p className="mt-2 text-sm text-[var(--warn)] wrap-text">{quote.label}</p>
            <p className="mt-2 text-sm text-[var(--muted)] wrap-text">
              {quote.symbol}: {quote.last ?? "no price"} · live={String(quote.is_live_market_data)}
              {quote.as_of ? ` · as of ${quote.as_of}` : ""}
            </p>
          </section>
        ) : null}
        {activity ? (
          <section className="card">
            <h3 className="font-semibold">Recent simulated history</h3>
            <p className="mt-2 text-sm text-[var(--warn)] wrap-text">{activity.label}</p>
            <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
              {activity.items.slice(0, 8).map((item) => (
                <li className="wrap-text" key={item.id}>
                  {formatChicagoTime(item.recorded_at)}: {item.kind} · {item.memo}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}

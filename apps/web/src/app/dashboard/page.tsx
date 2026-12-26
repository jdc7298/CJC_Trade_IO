"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import {
  AccountOverview,
  api,
  MarketOverview,
  PaperActivity,
  PortfolioView,
  PracticeSession,
  PracticeStatus,
  TechnicalAnalysis,
} from "@/lib/api";
import { formatChicagoTime } from "@/lib/format";

export default function DashboardPage() {
  const [account, setAccount] = useState<AccountOverview | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioView | null>(null);
  const [activity, setActivity] = useState<PaperActivity | null>(null);
  const [overview, setOverview] = useState<MarketOverview | null>(null);
  const [analysis, setAnalysis] = useState<TechnicalAnalysis | null>(null);
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [practice, setPractice] = useState<PracticeStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .practiceSession()
      .then(async (sessionValue) => {
        const [accountValue, portfolioValue, activityValue, overviewValue, analysisValue, practiceValue] =
          await Promise.all([
            api.account(),
            api.portfolio(),
            api.paperActivity(),
            api.marketOverview(),
            api.analysis("SPY"),
            api.practiceStatus(sessionValue.session_date),
          ]);
        setSession(sessionValue);
        setAccount(accountValue);
        setPortfolio(portfolioValue);
        setActivity(activityValue);
        setOverview(overviewValue);
        setAnalysis(analysisValue);
        setPractice(practiceValue);
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Stocks and trends</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Tester view of synthetic sample stocks and trends, then today’s practice trade. This is
            not live trading and not real money.
          </p>
        </div>
        {error ? <p className="text-[var(--danger)]">{error}</p> : null}
        {overview ? <p className="text-sm text-[var(--warn)] wrap-text">{overview.label}</p> : null}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {overview?.instruments.map((instrument) => (
            <div className="card" key={instrument.symbol}>
              <h3 className="font-semibold">{instrument.symbol}</h3>
              <p className="mt-2 text-sm text-[var(--muted)] wrap-text">{instrument.name}</p>
              <p className="mt-2 text-sm wrap-text">
                {instrument.quote.last ?? "no price"} · live={String(instrument.quote.is_live_market_data)}
              </p>
            </div>
          ))}
        </section>
        {analysis ? (
          <section className="card">
            <h3 className="font-semibold">{analysis.symbol} trend</h3>
            <p className="mt-2 text-sm text-[var(--warn)] wrap-text">{analysis.label}</p>
            <p className="mt-2 text-sm text-[var(--muted)] wrap-text">
              Last synthetic close {analysis.last_close} · trend {analysis.trend} · RSI {analysis.rsi_state}
            </p>
            <p className="mt-2 text-sm text-[var(--muted)]">{analysis.disclaimer}</p>
          </section>
        ) : null}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link className="card block min-h-28" href="/daily">
            <h3 className="font-semibold">Join today’s practice trade</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              One tap says you want to participate today. Come back later for the practice result.
            </p>
            {practice ? <p className="mt-2 text-sm text-[var(--warn)] wrap-text">{practice.label}</p> : null}
          </Link>
          <Link className="card block min-h-28" href="/charts">
            <h3 className="font-semibold">Charts</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Sample candles for stocks and ETFs. Synthetic data, not live market data.
            </p>
          </Link>
          <Link className="card block min-h-28 sm:col-span-2 lg:col-span-1" href="/research">
            <h3 className="font-semibold">Research</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Deterministic trend notes from synthetic sample bars. Not advice.
            </p>
          </Link>
        </section>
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
            {session ? (
              <p className="mt-2 text-sm text-[var(--muted)] wrap-text">
                Your own practice balance stays in your paper account. Sample session {session.session_date}.
              </p>
            ) : null}
          </section>
        ) : null}
        <section className="grid gap-4 sm:grid-cols-2">
          <Link className="card block min-h-28" href="/account">
            <h3 className="font-semibold">History</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Simulated deposits, withdrawals, and paper activity.
            </p>
          </Link>
          <Link className="card block min-h-28" href="/paper">
            <h3 className="font-semibold">Paper trading</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Paper orders fill at synthetic marks. They are not live orders.
            </p>
          </Link>
        </section>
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

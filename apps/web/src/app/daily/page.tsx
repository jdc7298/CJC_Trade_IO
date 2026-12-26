"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import {
  api,
  MarketOverview,
  PaperAccount,
  PracticeSession,
  PracticeStatus,
  TechnicalAnalysis,
} from "@/lib/api";

export default function DailyPage() {
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [overview, setOverview] = useState<MarketOverview | null>(null);
  const [analysis, setAnalysis] = useState<TechnicalAnalysis | null>(null);
  const [account, setAccount] = useState<PaperAccount | null>(null);
  const [practice, setPractice] = useState<PracticeStatus | null>(null);
  const [symbol, setSymbol] = useState("SPY");
  const [justJoined, setJustJoined] = useState(false);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadTrends(nextSymbol: string) {
    const [overviewValue, analysisValue] = await Promise.all([
      api.marketOverview(),
      api.analysis(nextSymbol),
    ]);
    setOverview(overviewValue);
    setAnalysis(analysisValue);
  }

  async function load() {
    const sessionValue = await api.practiceSession();
    setSession(sessionValue);
    await loadTrends(symbol);
    const practiceValue = await api.practiceStatus(sessionValue.session_date);
    if (practiceValue.status === "pending") {
      const resultValue = await api.practiceResult(sessionValue.session_date);
      setPractice(resultValue);
      setJustJoined(false);
    } else {
      setPractice(practiceValue);
    }
    setAccount(await api.paperAccount());
    setReady(true);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
    // Load once on first visit. Later trend taps call loadTrends directly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onJoin() {
    if (!session) {
      return;
    }
    try {
      const result = await api.joinPractice(session.session_date);
      setPractice(result);
      setJustJoined(true);
      setMessage(result.join_label);
      setError(null);
      setAccount(await api.paperAccount());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Join failed");
    }
  }

  async function onCancel() {
    if (!session || !practice?.allocation_id) {
      return;
    }
    try {
      await api.cancelOptIn(session.session_date, {
        allocation_id: practice.allocation_id,
        authorized_amount: practice.authorized_amount ?? practice.practice_amount,
      });
      const next = await api.practiceStatus(session.session_date);
      setPractice(next);
      setJustJoined(false);
      setMessage(next.label);
      setError(null);
      setAccount(await api.paperAccount());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancel failed");
    }
  }

  const pending = justJoined || practice?.status === "pending";
  const settled = practice?.status === "settled" && practice.result;

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Stocks, trends, and today’s practice trade</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Look at sample stocks and trends, then tap once if you want to join today’s practice
            trade. That tap is you saying you want to participate today. Come back later to see the
            practice result. This is simulated, not live trading, and not real money.
          </p>
        </div>
        {error ? <p className="text-[var(--danger)]">{error}</p> : null}
        {message ? <p className="text-[var(--accent)]">{message}</p> : null}
        {!practice && !error ? (
          <p className="text-sm text-[var(--muted)]">Loading sample stocks, trends, and your practice balance.</p>
        ) : null}

        {overview ? <p className="text-sm text-[var(--warn)] wrap-text">{overview.label}</p> : null}
        <div className="flex flex-wrap gap-2">
          {overview?.instruments.map((instrument) => (
            <button
              className={`btn text-sm ${
                symbol === instrument.symbol ? "border border-[var(--accent)]" : "btn-secondary"
              }`}
              key={instrument.symbol}
              onClick={() => {
                setSymbol(instrument.symbol);
                loadTrends(instrument.symbol).catch((err: Error) => setError(err.message));
              }}
              type="button"
            >
              {instrument.symbol} {instrument.quote.last ?? "—"}
            </button>
          ))}
        </div>
        {analysis ? (
          <section className="card">
            <h3 className="font-semibold">{analysis.symbol} trend</h3>
            <p className="mt-2 text-sm text-[var(--warn)] wrap-text">{analysis.label}</p>
            <p className="mt-2 text-sm text-[var(--muted)] wrap-text">
              Last synthetic close {analysis.last_close} · trend {analysis.trend} · RSI {analysis.rsi_state}
            </p>
            <p className="mt-2 text-sm text-[var(--muted)]">{analysis.disclaimer}</p>
            <p className="mt-3 text-sm">
              <Link className="text-[var(--accent)]" href="/charts">
                Open charts
              </Link>
              {" · "}
              <Link className="text-[var(--accent)]" href="/research">
                Open research
              </Link>
            </p>
          </section>
        ) : null}

        {account ? (
          <section className="card">
            <h3 className="font-semibold">Your practice balance</h3>
            <p className="mt-2 text-sm text-[var(--warn)] wrap-text">{account.balance.label}</p>
            <p className="mt-3 text-3xl font-semibold wrap-text">
              {account.balance.cash_usd ?? "—"} {account.balance.currency}
            </p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              This simulated cash stays in your own paper account. It is not pooled into a company
              main account.
            </p>
          </section>
        ) : null}

        <section className="card space-y-4">
          <h3 className="font-semibold">Join today’s practice trade</h3>
          {session ? (
            <p className="text-sm text-[var(--warn)] wrap-text">
              {session.label}. Sample session {session.session_date}. Practice amount{" "}
              {session.practice_amount} simulated dollars from your own balance.
            </p>
          ) : null}
          {session ? <p className="text-sm text-[var(--muted)]">{session.disclaimer}</p> : null}
          {practice ? <p className="text-sm text-[var(--warn)] wrap-text">{practice.label}</p> : null}
          {practice ? <p className="text-sm text-[var(--muted)]">{practice.disclaimer}</p> : null}

          {pending ? (
            <p className="text-sm text-[var(--muted)]">
              You joined this sample session. Come back later to see the practice result of that day.
            </p>
          ) : null}

          {settled && practice.result ? (
            <dl className="grid gap-2 text-sm text-[var(--muted)] sm:grid-cols-2">
              <div>Symbol: {practice.result.symbol}</div>
              <div>Quantity: {practice.result.quantity}</div>
              <div>Sample open: {practice.result.entry_price}</div>
              <div>Sample close: {practice.result.exit_price}</div>
              <div className="sm:col-span-2 wrap-text">
                Practice result: {practice.result.practice_pnl} simulated dollars
              </div>
              <div className="sm:col-span-2 wrap-text">{practice.result.label}</div>
            </dl>
          ) : null}

          {ready && practice && !practice.joined && practice.status !== "settled" ? (
            <button className="btn btn-primary w-full sm:w-auto" onClick={onJoin} type="button">
              Join today’s practice trade
            </button>
          ) : null}
          {practice?.status === "pending" || justJoined ? (
            <button className="btn btn-secondary w-full sm:w-auto" onClick={onCancel} type="button">
              Cancel today’s join
            </button>
          ) : null}
        </section>
      </div>
    </AppShell>
  );
}

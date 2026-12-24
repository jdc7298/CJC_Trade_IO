"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { AllocationView, api, PaperStrategy, ParticipationStatus } from "@/lib/api";

const SESSION_DATE = "2026-12-23";

export default function DailyPage() {
  const [strategies, setStrategies] = useState<PaperStrategy[]>([]);
  const [allocations, setAllocations] = useState<AllocationView[]>([]);
  const [participation, setParticipation] = useState<ParticipationStatus | null>(null);
  const [capital, setCapital] = useState("1000");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [strategyRows, allocationRows, participationValue] = await Promise.all([
      api.strategies(),
      api.allocations(),
      api.participation(SESSION_DATE),
    ]);
    setStrategies(strategyRows);
    setAllocations(allocationRows);
    setParticipation(participationValue);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  async function onAllocate(event: FormEvent) {
    event.preventDefault();
    const versionId = strategies[0]?.version_id;
    if (!versionId) {
      setError("No paper-eligible strategy is published.");
      return;
    }
    try {
      await api.allocate({
        strategy_version_id: versionId,
        max_capital: capital,
        risk_limit_fraction: "0.01",
      });
      setMessage("Simulated allocation recorded. This is not a transfer to the company.");
      setError(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Allocation failed");
    }
  }

  async function onOptIn() {
    const allocation = allocations[0];
    if (!allocation) {
      setError("Allocate simulated capital first.");
      return;
    }
    try {
      const result = await api.optIn(SESSION_DATE, {
        allocation_id: allocation.id,
        authorized_amount: allocation.max_capital,
      });
      setMessage(result.label);
      setError(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Opt-in failed");
    }
  }

  async function onCancel() {
    const allocation = allocations[0];
    if (!allocation) {
      return;
    }
    try {
      const result = await api.cancelOptIn(SESSION_DATE, {
        allocation_id: allocation.id,
        authorized_amount: allocation.max_capital,
      });
      setMessage(result.label);
      setError(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cancel failed");
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Daily trading center</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Review a paper strategy, allocate simulated capital, and voluntarily opt in for the
            sample session {SESSION_DATE}. Participation is optional. This is not live trading and
            not real money. No guaranteed returns.
          </p>
        </div>
        {error ? <p className="text-[var(--danger)]">{error}</p> : null}
        {message ? <p className="text-[var(--accent)]">{message}</p> : null}
        {participation ? (
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
            <h3 className="font-semibold">Session status</h3>
            <p className="mt-2 text-sm text-[var(--warn)]">{participation.label}</p>
            {participation.items.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--muted)]">
                No simulated allocation yet. Allocate paper capital before opting in.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
                {participation.items.map((item) => (
                  <li key={item.allocation_id}>
                    {item.opted_in ? "Opted in" : "Not opted in"}
                    {item.authorized_amount ? ` · authorized ${item.authorized_amount}` : ""}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}
        {strategies.map((strategy) => (
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5" key={strategy.id}>
            <p className="text-sm text-[var(--warn)]">{strategy.label}</p>
            <h3 className="mt-2 font-semibold">{strategy.name}</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">{strategy.description}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">{strategy.disclaimer}</p>
          </section>
        ))}
        <form className="flex flex-wrap gap-3" onSubmit={onAllocate}>
          <input
            className="rounded border border-[var(--line)] bg-[#0b1220] px-3 py-2"
            value={capital}
            onChange={(event) => setCapital(event.target.value)}
          />
          <button className="rounded bg-[var(--accent)] px-4 py-2 font-medium text-[#06221f]" type="submit">
            Allocate simulated capital
          </button>
        </form>
        <div className="flex gap-3">
          <button className="rounded border border-[var(--line)] px-4 py-2" onClick={onOptIn} type="button">
            Opt in for session
          </button>
          <button className="rounded border border-[var(--line)] px-4 py-2" onClick={onCancel} type="button">
            Cancel opt-in
          </button>
        </div>
        <ul className="text-sm text-[var(--muted)]">
          {allocations.map((allocation) => (
            <li key={allocation.id}>
              {allocation.label}: {allocation.max_capital}
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}

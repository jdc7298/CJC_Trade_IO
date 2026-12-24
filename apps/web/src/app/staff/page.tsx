"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api, AuditEvent, StaffPerformance, StaffRisk, StaffStrategy } from "@/lib/api";

export default function StaffPage() {
  const [strategies, setStrategies] = useState<StaffStrategy[]>([]);
  const [risk, setRisk] = useState<StaffRisk | null>(null);
  const [performance, setPerformance] = useState<StaffPerformance | null>(null);
  const [audit, setAudit] = useState<AuditEvent[]>([]);
  const [name, setName] = useState("Staff Draft Overlay");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const [strategyRows, riskValue, performanceValue, auditRows] = await Promise.all([
        api.staffStrategies(),
        api.staffRisk(),
        api.staffPerformance(),
        api.staffAudit(),
      ]);
      setStrategies(strategyRows);
      setRisk(riskValue);
      setPerformance(performanceValue);
      setAudit(auditRows);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load staff desk");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function onDraft(event: FormEvent) {
    event.preventDefault();
    try {
      await api.staffCreateDraft({
        name,
        description: "Simulated draft for staff review. Live eligibility stays disabled.",
        rules_ref: "Paper only.",
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to draft strategy");
    }
  }

  async function transition(id: string, action: "submit" | "approve" | "publish" | "suspend") {
    try {
      await api.staffTransition(id, action);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update strategy");
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Staff command center</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Staff can draft, review, approve, publish, and suspend paper strategies. Staff cannot
            move customer money or place live orders.
          </p>
        </div>
        {error ? <p className="text-[var(--danger)]">{error}</p> : null}
        {risk ? (
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
            <p className="text-sm text-[var(--warn)]">{risk.label}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Allocations: {risk.allocation_count} · simulated capital {risk.allocated_simulated_capital} ·
              live trading {risk.live_trading_enabled ? "enabled" : "disabled"}
            </p>
          </section>
        ) : null}
        {performance ? (
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
            <p className="text-sm text-[var(--warn)]">{performance.label}</p>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Paper orders {performance.paper_orders} · paper fills {performance.paper_fills} · live
              results unavailable
            </p>
          </section>
        ) : null}
        <form className="flex gap-3" onSubmit={onDraft}>
          <input
            className="flex-1 rounded border border-[var(--line)] bg-[#0b1220] px-3 py-2"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <button className="rounded bg-[var(--accent)] px-4 py-2 font-medium text-[#06221f]" type="submit">
            Draft strategy
          </button>
        </form>
        <div className="space-y-3">
          {strategies.map((strategy) => (
            <article className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4" key={strategy.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{strategy.name}</h3>
                  <p className="text-sm text-[var(--muted)]">
                    {strategy.status} · live eligible: no
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-sm">
                  {strategy.status === "draft" ? (
                    <button className="rounded border border-[var(--line)] px-2 py-1" onClick={() => transition(strategy.id, "submit")} type="button">
                      Submit review
                    </button>
                  ) : null}
                  {strategy.status === "in_validation" ? (
                    <button className="rounded border border-[var(--line)] px-2 py-1" onClick={() => transition(strategy.id, "approve")} type="button">
                      Approve
                    </button>
                  ) : null}
                  {strategy.status === "approved" ? (
                    <button className="rounded border border-[var(--line)] px-2 py-1" onClick={() => transition(strategy.id, "publish")} type="button">
                      Publish paper
                    </button>
                  ) : null}
                  {strategy.status === "paper_eligible" ? (
                    <button className="rounded border border-[var(--line)] px-2 py-1" onClick={() => transition(strategy.id, "suspend")} type="button">
                      Suspend
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
        <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
          <h3 className="font-semibold">Audit</h3>
          <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
            {audit.slice(0, 12).map((event) => (
              <li key={event.id}>
                {event.action}: {event.detail}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}

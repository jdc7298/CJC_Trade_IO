"use client";

import { FormEvent, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api, PaperAccount, PaperActivity, ReconciliationView } from "@/lib/api";
import { formatChicagoTime } from "@/lib/format";

export default function AccountPage() {
  const [account, setAccount] = useState<PaperAccount | null>(null);
  const [activity, setActivity] = useState<PaperActivity | null>(null);
  const [recon, setRecon] = useState<ReconciliationView | null>(null);
  const [amount, setAmount] = useState("25");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [accountValue, activityValue] = await Promise.all([api.paperAccount(), api.paperActivity()]);
    setAccount(accountValue);
    setActivity(activityValue);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  async function onWithdraw(event: FormEvent) {
    event.preventDefault();
    try {
      const result = await api.paperWithdraw(amount, `wd-${Date.now()}`);
      setMessage(`${result.label}. Simulated cash is now ${result.cash_usd}.`);
      setError(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulated withdrawal failed");
    }
  }

  async function onDeposit(event: FormEvent) {
    event.preventDefault();
    try {
      const result = await api.paperDeposit(amount, `dep-${Date.now()}`);
      setMessage(`${result.label}. Simulated cash is now ${result.cash_usd}.`);
      setError(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulated deposit failed");
    }
  }

  async function onReconcile() {
    try {
      setRecon(await api.reconcile());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reconciliation failed");
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Account</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Simulated deposits and withdrawals change only the paper ledger. They are not bank or
            brokerage transfers. This is not live trading and not real money. There is no fee and no
            recruitment condition to withdraw simulated cash.
          </p>
        </div>
        {error ? <p className="text-[var(--danger)]">{error}</p> : null}
        {message ? <p className="text-[var(--accent)]">{message}</p> : null}
        {account ? (
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
            <p className="text-sm text-[var(--warn)]">{account.balance.label}</p>
            <p className="mt-3 text-3xl font-semibold">{account.balance.cash_usd} USD</p>
          </section>
        ) : null}
        <form className="flex flex-wrap gap-3" onSubmit={onDeposit}>
          <input
            className="rounded border border-[var(--line)] bg-[#0b1220] px-3 py-2"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
          <button className="rounded border border-[var(--line)] px-4 py-2" type="submit">
            Simulated deposit
          </button>
          <button className="rounded bg-[var(--accent)] px-4 py-2 font-medium text-[#06221f]" onClick={onWithdraw} type="button">
            Request simulated withdrawal
          </button>
          <button className="rounded border border-[var(--line)] px-4 py-2" onClick={onReconcile} type="button">
            Reconcile paper ledger
          </button>
        </form>
        {recon ? (
          <p className="text-sm text-[var(--warn)]">
            {recon.label}: {recon.status}, breaks {recon.break_count}, ledger cash {recon.ledger_cash}
          </p>
        ) : null}
        {activity ? (
          <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5">
            <h3 className="font-semibold">Simulated history</h3>
            <p className="mt-2 text-sm text-[var(--warn)]">{activity.label}</p>
            <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
              {activity.items.length === 0 ? <li>No simulated activity yet.</li> : null}
              {activity.items.map((item) => (
                <li key={item.id}>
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

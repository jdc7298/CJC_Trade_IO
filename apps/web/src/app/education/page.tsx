"use client";

import { AppShell } from "@/components/AppShell";

export default function EducationPage() {
  return (
    <AppShell>
      <div className="space-y-4">
        <h2 className="text-2xl font-semibold">Education</h2>
        <p className="text-sm text-[var(--muted)]">
          Education content is a placeholder in this simulated build. Lessons will explain paper
          trading, risk, and labeled sample data. Nothing here promises returns.
        </p>
        <section className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-5 text-sm text-[var(--muted)]">
          Coming next: beginner explainers for simulated balances, daily opt-in, and why paper
          results are not live performance.
        </section>
      </div>
    </AppShell>
  );
}

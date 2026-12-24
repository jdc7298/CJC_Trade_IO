"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await api.login(email, password);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-md rounded-xl border border-[var(--line)] bg-[var(--card)] p-6">
        <h2 className="text-xl font-semibold">Log in</h2>
        <p className="mt-2 text-sm text-[var(--warn)]">
          Tester login for a simulated platform. This is not live trading and not real money.
        </p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Local accounts only. Seeded tester: user@cjc.local / UserDev123!. Staff: admin@cjc.local.
        </p>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <label className="block text-sm">
            Email
            <input
              className="mt-1 w-full rounded border border-[var(--line)] bg-[#0b1220] px-3 py-2"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              required
            />
          </label>
          <label className="block text-sm">
            Password
            <input
              className="mt-1 w-full rounded border border-[var(--line)] bg-[#0b1220] px-3 py-2"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              required
            />
          </label>
          {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
          <button
            className="w-full rounded bg-[var(--accent)] px-4 py-2 font-medium text-[#06221f] disabled:opacity-60"
            disabled={pending}
            type="submit"
          >
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-4 text-sm text-[var(--muted)]">
          Need an account? <Link href="/register">Register</Link>
        </p>
      </div>
    </AppShell>
  );
}

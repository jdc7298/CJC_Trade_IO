"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";

export default function RegisterPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await api.register(email, password, displayName);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-md rounded-xl border border-[var(--line)] bg-[var(--card)] p-6">
        <h2 className="text-xl font-semibold">Create a local account</h2>
        <p className="mt-2 text-sm text-[var(--warn)]">
          New tester accounts receive labeled paper cash. This is not live trading and not real
          money.
        </p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          New accounts receive the customer role. This is development authentication, not a
          production identity vendor.
        </p>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <label className="block text-sm">
            Display name
            <input
              className="mt-1 w-full rounded border border-[var(--line)] bg-[#0b1220] px-3 py-2"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              required
            />
          </label>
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
            Password (10+ characters)
            <input
              className="mt-1 w-full rounded border border-[var(--line)] bg-[#0b1220] px-3 py-2"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              minLength={10}
              required
            />
          </label>
          {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
          <button
            className="w-full rounded bg-[var(--accent)] px-4 py-2 font-medium text-[#06221f] disabled:opacity-60"
            disabled={pending}
            type="submit"
          >
            {pending ? "Creating…" : "Create account"}
          </button>
        </form>
        <p className="mt-4 text-sm text-[var(--muted)]">
          Already registered? <Link href="/login">Log in</Link>
        </p>
      </div>
    </AppShell>
  );
}

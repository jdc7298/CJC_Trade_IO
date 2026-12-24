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
      <div className="card mx-auto w-full max-w-md">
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
              className="field"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              autoComplete="nickname"
              required
            />
          </label>
          <label className="block text-sm">
            Email
            <input
              className="field"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              autoComplete="username"
              required
            />
          </label>
          <label className="block text-sm">
            Password (10+ characters)
            <input
              className="field"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              autoComplete="new-password"
              minLength={10}
              required
            />
          </label>
          {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
          <button className="btn btn-primary w-full disabled:opacity-60" disabled={pending} type="submit">
            {pending ? "Creating…" : "Create account"}
          </button>
        </form>
        <p className="mt-4 text-sm text-[var(--muted)]">
          Already registered?{" "}
          <Link className="inline-flex min-h-11 items-center text-[var(--accent)]" href="/login">
            Log in
          </Link>
        </p>
      </div>
    </AppShell>
  );
}

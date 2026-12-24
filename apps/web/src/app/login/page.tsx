"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { api } from "@/lib/api";

function isLocalDevelopmentHost(hostname: string) {
  return hostname === "localhost" || hostname === "127.0.0.1";
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [showLocalCredentials, setShowLocalCredentials] = useState(false);

  useEffect(() => {
    setShowLocalCredentials(
      process.env.NODE_ENV === "development" && isLocalDevelopmentHost(window.location.hostname),
    );
  }, []);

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
      <div className="card mx-auto w-full max-w-md">
        <h2 className="text-xl font-semibold">Log in</h2>
        <p className="mt-2 text-sm text-[var(--warn)]">
          Tester login for a simulated platform. This is not live trading and not real money.
        </p>
        {showLocalCredentials ? (
          <p className="mt-2 text-sm text-[var(--muted)] wrap-text">
            Local development accounts only. Seeded tester: user@cjc.local / UserDev123!. Staff:
            admin@cjc.local / AdminDev123!.
          </p>
        ) : (
          <p className="mt-2 text-sm text-[var(--muted)]">
            Use the tester account provided for this simulated environment. Passwords are not shown
            on this screen.
          </p>
        )}
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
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
            Password
            <input
              className="field"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
          <button className="btn btn-primary w-full disabled:opacity-60" disabled={pending} type="submit">
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="mt-4 text-sm text-[var(--muted)]">
          Need an account?{" "}
          <Link className="inline-flex min-h-11 items-center" href="/register">
            Register
          </Link>
        </p>
      </div>
    </AppShell>
  );
}

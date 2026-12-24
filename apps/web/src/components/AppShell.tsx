"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { api, UserPublic } from "@/lib/api";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserPublic | null>(null);

  useEffect(() => {
    if (pathname === "/login" || pathname === "/register") {
      setUser(null);
      return;
    }
    api
      .me()
      .then(setUser)
      .catch(() => {
        setUser(null);
        router.replace("/login");
      });
  }, [pathname, router]);

  async function onLogout() {
    await api.logout();
    setUser(null);
    router.replace("/login");
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--line)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">CJC Trade IO</p>
            <h1 className="text-lg font-semibold">Simulated tester platform</h1>
          </div>
          <nav className="flex flex-wrap items-center gap-3 text-sm">
            {user ? (
              <>
                <Link className={pathname === "/dashboard" ? "text-[var(--accent)]" : ""} href="/dashboard">
                  Dashboard
                </Link>
                <Link className={pathname === "/research" ? "text-[var(--accent)]" : ""} href="/research">
                  Research
                </Link>
                <Link className={pathname === "/charts" ? "text-[var(--accent)]" : ""} href="/charts">
                  Charts
                </Link>
                <Link className={pathname === "/daily" ? "text-[var(--accent)]" : ""} href="/daily">
                  Daily
                </Link>
                <Link className={pathname === "/paper" ? "text-[var(--accent)]" : ""} href="/paper">
                  Paper
                </Link>
                <Link className={pathname === "/education" ? "text-[var(--accent)]" : ""} href="/education">
                  Education
                </Link>
                <Link className={pathname === "/account" ? "text-[var(--accent)]" : ""} href="/account">
                  Account
                </Link>
                {user.role === "admin" ? (
                  <>
                    <Link className={pathname === "/staff" ? "text-[var(--accent)]" : ""} href="/staff">
                      Staff
                    </Link>
                    <Link className={pathname === "/admin" ? "text-[var(--accent)]" : ""} href="/admin">
                      Admin
                    </Link>
                  </>
                ) : null}
                <span className="text-[var(--muted)]">
                  {user.display_name} · {user.role}
                </span>
                <button
                  className="rounded border border-[var(--line)] px-3 py-1 hover:border-[var(--accent)]"
                  onClick={onLogout}
                  type="button"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/login">Log in</Link>
                <Link href="/register">Register</Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      <footer className="border-t border-[var(--line)] px-4 py-4 text-center text-xs text-[var(--muted)]">
        Simulated tester build. Paper balances are not real money. Live brokerage and live trading
        are disabled.
      </footer>
    </div>
  );
}

export function useCurrentUser() {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .me()
      .then((value) => {
        setUser(value);
        setError(null);
      })
      .catch((err: Error) => {
        setUser(null);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  return { user, loading, error };
}

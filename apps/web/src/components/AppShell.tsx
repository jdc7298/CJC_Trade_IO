"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { api, UserPublic } from "@/lib/api";

const CUSTOMER_LINKS = [
  { href: "/dashboard", label: "Stocks" },
  { href: "/research", label: "Research" },
  { href: "/charts", label: "Charts" },
  { href: "/daily", label: "Practice" },
  { href: "/paper", label: "Paper" },
  { href: "/education", label: "Education" },
  { href: "/account", label: "Account" },
] as const;

const STAFF_LINKS = [
  { href: "/staff", label: "Staff" },
  { href: "/admin", label: "Admin" },
] as const;

function navClass(active: boolean) {
  return `inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-sm ${
    active ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--foreground)]"
  }`;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserPublic | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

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
    setMenuOpen(false);
    router.replace("/login");
  }

  const links = user
    ? [...CUSTOMER_LINKS, ...(user.role === "admin" ? STAFF_LINKS : [])]
    : [
        { href: "/login", label: "Log in" },
        { href: "/register", label: "Register" },
      ];

  return (
    <div className="min-h-screen overflow-x-clip">
      <header className="border-b border-[var(--line)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.16em] text-[var(--gold)]">CJC Trade IO</p>
            <h1 className="truncate text-base font-semibold sm:text-lg">Simulated tester platform</h1>
          </div>
          <button
            aria-controls="site-nav"
            aria-expanded={menuOpen}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[var(--line)] px-3 text-sm lg:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
          <nav className="hidden items-center gap-1 lg:flex" id="site-nav-desktop">
            {links.map((link) => (
              <Link className={navClass(pathname === link.href)} href={link.href} key={link.href}>
                {link.label}
              </Link>
            ))}
            {user ? (
              <>
                <span className="px-2 text-sm text-[var(--muted)]">
                  {user.display_name} · {user.role}
                </span>
                <button
                  className="inline-flex min-h-11 items-center rounded-lg border border-[var(--line)] px-3 py-2 text-sm hover:border-[var(--accent)]"
                  onClick={onLogout}
                  type="button"
                >
                  Log out
                </button>
              </>
            ) : null}
          </nav>
        </div>
        {menuOpen ? (
          <nav className="border-t border-[var(--line)] px-4 py-3 lg:hidden" id="site-nav">
            <div className="mx-auto flex max-w-6xl flex-col gap-1">
              {links.map((link) => (
                <Link className={navClass(pathname === link.href)} href={link.href} key={link.href}>
                  {link.label}
                </Link>
              ))}
              {user ? (
                <>
                  <p className="px-3 py-2 text-sm text-[var(--muted)]">
                    {user.display_name} · {user.role}
                  </p>
                  <button
                    className="inline-flex min-h-11 items-center rounded-lg border border-[var(--line)] px-3 py-2 text-left text-sm hover:border-[var(--accent)]"
                    onClick={onLogout}
                    type="button"
                  >
                    Log out
                  </button>
                </>
              ) : null}
            </div>
          </nav>
        ) : null}
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-8">{children}</main>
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

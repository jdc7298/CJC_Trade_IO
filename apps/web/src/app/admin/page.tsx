"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { api, Role, UserPublic } from "@/lib/api";

export default function AdminPage() {
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setUsers(await api.users());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load users");
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function changeRole(user: UserPublic, role: Role) {
    try {
      await api.updateUser(user.id, { role });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update role");
    }
  }

  function roleButton(user: UserPublic) {
    return user.role === "customer" ? (
      <button className="btn btn-secondary" onClick={() => changeRole(user, "admin")} type="button">
        Make admin
      </button>
    ) : (
      <button className="btn btn-secondary" onClick={() => changeRole(user, "customer")} type="button">
        Make customer
      </button>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Admin accounts</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Role changes are limited to administrators. Customer accounts cannot open this page
            through the API.
          </p>
        </div>
        {error ? <p className="text-[var(--danger)]">{error}</p> : null}
        <div className="space-y-3 md:hidden">
          {users.map((user) => (
            <article className="card" key={user.id}>
              <h3 className="font-semibold wrap-text">{user.display_name}</h3>
              <p className="mt-1 text-sm text-[var(--muted)] wrap-text">{user.email}</p>
              <p className="mt-2 text-sm text-[var(--muted)]">
                {user.role} · {user.is_active ? "active" : "disabled"}
              </p>
              <div className="mt-3">{roleButton(user)}</div>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--card)] md:block">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="border-b border-[var(--line)] text-[var(--muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Active</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr className="border-b border-[var(--line)] last:border-0" key={user.id}>
                  <td className="px-4 py-3">{user.display_name}</td>
                  <td className="px-4 py-3 wrap-text">{user.email}</td>
                  <td className="px-4 py-3">{user.role}</td>
                  <td className="px-4 py-3">{user.is_active ? "yes" : "no"}</td>
                  <td className="px-4 py-3">{roleButton(user)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}

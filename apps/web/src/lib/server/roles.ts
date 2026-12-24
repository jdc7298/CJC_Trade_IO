export type Role = "customer" | "admin";

const ROLE_PERMISSIONS: Record<Role, ReadonlySet<string>> = {
  customer: new Set(["account.read_self", "providers.read", "paper.read_self", "paper.write_self"]),
  admin: new Set([
    "account.read_self",
    "providers.read",
    "paper.read_self",
    "paper.write_self",
    "admin.users.read",
    "admin.users.write",
    "admin.audit.read",
    "staff.strategies.write",
    "staff.risk.read",
    "staff.participation.read",
  ]),
};

export function permissionsFor(role: string): string[] {
  return [...(ROLE_PERMISSIONS[role as Role] ?? new Set())].sort();
}

export function hasPermission(role: string, permission: string): boolean {
  return ROLE_PERMISSIONS[role as Role]?.has(permission) ?? false;
}

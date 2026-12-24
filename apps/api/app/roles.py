from enum import StrEnum


class Role(StrEnum):
    CUSTOMER = "customer"
    ADMIN = "admin"


ROLE_PERMISSIONS: dict[str, frozenset[str]] = {
    Role.CUSTOMER: frozenset(
        {
            "account.read_self",
            "providers.read",
            "paper.read_self",
            "paper.write_self",
        }
    ),
    Role.ADMIN: frozenset(
        {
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
        }
    ),
}


def permissions_for(role: str) -> frozenset[str]:
    return ROLE_PERMISSIONS.get(role, frozenset())


def has_permission(role: str, permission: str) -> bool:
    return permission in permissions_for(role)

from enum import StrEnum


class Role(StrEnum):
    CUSTOMER = "customer"
    ADMIN = "admin"


ROLE_PERMISSIONS: dict[str, frozenset[str]] = {
    Role.CUSTOMER: frozenset(
        {
            "account.read_self",
            "providers.read",
        }
    ),
    Role.ADMIN: frozenset(
        {
            "account.read_self",
            "providers.read",
            "admin.users.read",
            "admin.users.write",
            "admin.audit.read",
        }
    ),
}


def permissions_for(role: str) -> frozenset[str]:
    return ROLE_PERMISSIONS.get(role, frozenset())


def has_permission(role: str, permission: str) -> bool:
    return permission in permissions_for(role)

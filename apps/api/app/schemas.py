from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.balances import AccountBalanceView
from app.roles import Role


def normalize_email(value: str) -> str:
    email = value.strip().lower()
    if "@" not in email:
        raise ValueError("Invalid email address")
    local, _, domain = email.partition("@")
    if not local or "." not in domain:
        raise ValueError("Invalid email address")
    return email


class RegisterRequest(BaseModel):
    email: str
    password: str = Field(min_length=10, max_length=128)
    display_name: str = Field(min_length=1, max_length=120)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return normalize_email(value)


class LoginRequest(BaseModel):
    email: str
    password: str

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return normalize_email(value)


class UserPublic(BaseModel):
    id: UUID
    email: str
    display_name: str
    role: Role
    is_active: bool
    permissions: list[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class AuthResponse(BaseModel):
    user: UserPublic
    token_type: str = "bearer"


class AdminUserUpdate(BaseModel):
    role: Role | None = None
    is_active: bool | None = None


class AuditEventPublic(BaseModel):
    id: UUID
    actor_user_id: UUID | None
    action: str
    detail: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ProviderStatus(BaseModel):
    name: str
    mode: str
    connected: bool
    live: bool
    label: str
    detail: str


class MarketQuoteView(BaseModel):
    source: str
    label: str
    is_live_market_data: bool
    symbol: str
    last: str | None = None


class AICompletionView(BaseModel):
    source: str
    label: str
    available: bool
    text: str


class AccountOverview(BaseModel):
    user_id: UUID
    brokerage_connected: bool
    live_trading_enabled: bool
    balance: AccountBalanceView

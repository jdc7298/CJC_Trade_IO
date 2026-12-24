from decimal import Decimal
from enum import StrEnum

from pydantic import BaseModel, Field, model_validator

SIMULATED_BALANCE_LABEL = "SIMULATED BALANCE — not a brokerage balance"
UNAVAILABLE_BALANCE_LABEL = "UNAVAILABLE — no brokerage balance is connected"


class BalanceSource(StrEnum):
    SIMULATED = "simulated"
    UNAVAILABLE = "unavailable"
    BROKERAGE = "brokerage"


class AccountBalanceView(BaseModel):
    """Customer-facing balance payload. Simulated values must stay labeled."""

    source: BalanceSource
    label: str
    is_brokerage_balance: bool
    cash_usd: Decimal | None = None
    currency: str = "USD"
    account_kind: str = Field(default="simulated")

    @model_validator(mode="after")
    def enforce_labeling_rules(self) -> "AccountBalanceView":
        if self.source == BalanceSource.BROKERAGE:
            if not self.is_brokerage_balance:
                raise ValueError("Brokerage balances must be marked as brokerage balances.")
            return self

        if self.is_brokerage_balance:
            raise ValueError(
                "Simulated or unavailable balances cannot be presented as brokerage balances."
            )

        if self.source == BalanceSource.SIMULATED:
            if "simulated" not in self.label.lower():
                raise ValueError("Simulated balances must be labeled as simulated.")
            if "not a brokerage balance" not in self.label.lower():
                raise ValueError(
                    "Simulated balances must state that they are not brokerage balances."
                )
            if self.account_kind != "simulated":
                raise ValueError("Simulated balances must use account_kind=simulated.")

        if self.source == BalanceSource.UNAVAILABLE and "unavailable" not in self.label.lower():
            raise ValueError("Unavailable balances must be labeled as unavailable.")

        return self


def simulated_balance(cash_usd: Decimal) -> AccountBalanceView:
    return AccountBalanceView(
        source=BalanceSource.SIMULATED,
        label=SIMULATED_BALANCE_LABEL,
        is_brokerage_balance=False,
        cash_usd=cash_usd,
        account_kind="simulated",
    )


def unavailable_balance() -> AccountBalanceView:
    return AccountBalanceView(
        source=BalanceSource.UNAVAILABLE,
        label=UNAVAILABLE_BALANCE_LABEL,
        is_brokerage_balance=False,
        cash_usd=None,
        account_kind="none",
    )


def assert_not_presented_as_brokerage(balance: AccountBalanceView) -> None:
    if balance.source != BalanceSource.BROKERAGE and balance.is_brokerage_balance:
        raise ValueError("Non-brokerage balances cannot be presented as brokerage balances.")
    if balance.source == BalanceSource.SIMULATED and "simulated" not in balance.label.lower():
        raise ValueError("Simulated balances must remain labeled.")

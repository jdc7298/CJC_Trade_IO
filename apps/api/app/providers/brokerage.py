from abc import ABC, abstractmethod
from decimal import Decimal
from uuid import UUID

from app.balances import AccountBalanceView, simulated_balance, unavailable_balance
from app.schemas import ProviderStatus


class BrokerageProvider(ABC):
    """Provider-independent brokerage interface. Live adapters are not included."""

    @abstractmethod
    def status(self) -> ProviderStatus:
        raise NotImplementedError

    @abstractmethod
    def get_balance(self, user_id: UUID, simulated_cash: Decimal | None) -> AccountBalanceView:
        raise NotImplementedError

    @abstractmethod
    def submit_live_order(self, user_id: UUID, payload: dict) -> None:
        raise NotImplementedError


class StubBrokerageProvider(BrokerageProvider):
    """Local stub. Returns labeled simulated balances and never live brokerage data."""

    def status(self) -> ProviderStatus:
        return ProviderStatus(
            name="brokerage",
            mode="stub",
            connected=False,
            live=False,
            label="STUB — no brokerage provider is connected",
            detail=(
                "Phase 1 uses a local stub. Live brokerage, deposits, and withdrawals "
                "are disabled. Simulated balances are labeled and are not brokerage balances."
            ),
        )

    def get_balance(self, user_id: UUID, simulated_cash: Decimal | None) -> AccountBalanceView:
        del user_id
        if simulated_cash is None:
            return unavailable_balance()
        return simulated_balance(simulated_cash)

    def submit_live_order(self, user_id: UUID, payload: dict) -> None:
        del user_id, payload
        raise PermissionError("Live brokerage orders are disabled in the Phase 1 foundation.")


def get_brokerage_provider() -> BrokerageProvider:
    return StubBrokerageProvider()

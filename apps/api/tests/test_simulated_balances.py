from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.balances import (
    SIMULATED_BALANCE_LABEL,
    AccountBalanceView,
    BalanceSource,
    simulated_balance,
)
from app.providers.brokerage import StubBrokerageProvider
from tests.conftest import auth_header


def test_account_balance_is_labeled_simulated(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    response = client.get("/accounts/me", headers=headers)
    assert response.status_code == 200, response.text
    body = response.json()
    balance = body["balance"]

    assert body["brokerage_connected"] is False
    assert body["live_trading_enabled"] is False
    assert balance["source"] == "simulated"
    assert balance["is_brokerage_balance"] is False
    assert balance["account_kind"] == "simulated"
    assert "simulated" in balance["label"].lower()
    assert "not a brokerage balance" in balance["label"].lower()
    assert balance["label"] == SIMULATED_BALANCE_LABEL
    assert Decimal(str(balance["cash_usd"])) == Decimal("100000.00")


def test_stub_never_returns_brokerage_source():
    provider = StubBrokerageProvider()
    balance = provider.get_balance(user_id=__import__("uuid").uuid4(), simulated_cash=Decimal("250.00"))
    payload = balance.model_dump()
    assert payload["source"] != "brokerage"
    assert payload["is_brokerage_balance"] is False
    assert payload["source"] == "simulated"


def test_simulated_balance_cannot_be_marked_as_brokerage():
    with pytest.raises(ValidationError):
        AccountBalanceView(
            source=BalanceSource.SIMULATED,
            label=SIMULATED_BALANCE_LABEL,
            is_brokerage_balance=True,
            cash_usd=Decimal("100.00"),
            account_kind="simulated",
        )


def test_unlabeled_simulated_balance_is_rejected():
    with pytest.raises(ValidationError):
        AccountBalanceView(
            source=BalanceSource.SIMULATED,
            label="Cash available",
            is_brokerage_balance=False,
            cash_usd=Decimal("100.00"),
            account_kind="simulated",
        )


def test_helper_builds_labeled_simulated_balance():
    balance = simulated_balance(Decimal("42.00"))
    assert balance.is_brokerage_balance is False
    assert balance.source == BalanceSource.SIMULATED
    assert "simulated" in balance.label.lower()


def test_live_orders_are_disabled(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    response = client.post("/accounts/live-orders", headers=headers)
    assert response.status_code == 403
    assert "disabled" in response.json()["detail"].lower()


def test_market_data_quote_is_synthetic_not_live(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    response = client.get("/providers/market-data/quote?symbol=SPY", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert body["is_live_market_data"] is False
    assert body["source"] == "synthetic"
    assert body["last"] is not None
    assert body["is_mock"] is True
    assert "synthetic" in body["label"].lower()
    assert "not live" in body["label"].lower()


def test_ai_stub_is_unavailable(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    response = client.post("/providers/ai/complete", headers=headers, json={"prompt": "Summarize SPY"})
    assert response.status_code == 200
    body = response.json()
    assert body["available"] is False
    assert body["source"] == "unavailable"


def test_health_reports_live_trading_disabled(client: TestClient):
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["live_trading_enabled"] is False
    assert body["brokerage_connected"] is False
    assert body["database"] == "postgresql"

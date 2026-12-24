from datetime import date
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.models import StrategyVersion
from tests.conftest import auth_header


def test_paper_account_is_labeled_simulated(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    response = client.get("/paper/account", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert body["environment"] == "simulated"
    assert "simulated" in body["label"].lower()
    assert body["balance"]["is_brokerage_balance"] is False
    assert "simulated" in body["balance"]["label"].lower()
    assert Decimal(body["balance"]["cash_usd"]) == Decimal("100000.00")


def test_simulated_deposit_and_withdrawal_update_ledger(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    deposit = client.post(
        "/paper/deposits",
        headers={**headers, "Idempotency-Key": "dep-1"},
        json={"amount": "250.00"},
    )
    assert deposit.status_code == 200, deposit.text
    assert Decimal(deposit.json()["cash_usd"]) == Decimal("100250.00")
    assert "simulated" in deposit.json()["label"].lower()

    replay = client.post(
        "/paper/deposits",
        headers={**headers, "Idempotency-Key": "dep-1"},
        json={"amount": "250.00"},
    )
    assert replay.status_code == 200
    assert Decimal(replay.json()["cash_usd"]) == Decimal("100250.00")

    withdrawal = client.post(
        "/paper/withdrawals",
        headers={**headers, "Idempotency-Key": "wd-1"},
        json={"amount": "50.00"},
    )
    assert withdrawal.status_code == 200, withdrawal.text
    assert Decimal(withdrawal.json()["cash_usd"]) == Decimal("100200.00")
    assert "simulated" in withdrawal.json()["label"].lower()


def test_withdrawal_cannot_exceed_simulated_cash(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    response = client.post(
        "/paper/withdrawals",
        headers={**headers, "Idempotency-Key": "wd-too-much"},
        json={"amount": "999999.00"},
    )
    assert response.status_code == 400


def test_paper_order_updates_portfolio_and_rejects_duplicate(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    order = client.post(
        "/paper/orders",
        headers=headers,
        json={"client_order_id": "ord-1", "symbol": "SPY", "side": "buy", "quantity": "2"},
    )
    assert order.status_code == 200, order.text
    assert order.json()["environment"] == "simulated"
    assert "simulated" in order.json()["label"].lower()

    duplicate = client.post(
        "/paper/orders",
        headers=headers,
        json={"client_order_id": "ord-1", "symbol": "SPY", "side": "buy", "quantity": "2"},
    )
    assert duplicate.status_code == 200
    assert duplicate.json()["id"] == order.json()["id"]

    portfolio = client.get("/portfolio", headers=headers)
    assert portfolio.status_code == 200
    body = portfolio.json()
    assert body["is_brokerage_balance"] is False
    assert "simulated" in body["label"].lower()
    assert body["positions"][0]["symbol"] == "SPY"


def test_allocation_opt_in_and_cancel(client: TestClient, db_session):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    strategies = client.get("/strategies", headers=headers)
    assert strategies.status_code == 200
    version_id = strategies.json()[0]["version_id"]
    allocation = client.post(
        "/allocations",
        headers=headers,
        json={"strategy_version_id": version_id, "max_capital": "1000.00", "risk_limit_fraction": "0.01"},
    )
    assert allocation.status_code == 200, allocation.text
    allocation_id = allocation.json()["id"]
    session = date(2026, 12, 23).isoformat()
    opted = client.post(
        f"/participation/{session}/opt-in",
        headers=headers,
        json={"allocation_id": allocation_id, "authorized_amount": "500.00"},
    )
    assert opted.status_code == 200, opted.text
    assert opted.json()["opted_in"] is True
    status = client.get(f"/participation/{session}", headers=headers)
    assert status.status_code == 200, status.text
    assert status.json()["live_trading_enabled"] is False
    assert any(item["opted_in"] is True for item in status.json()["items"])
    cancelled = client.post(
        f"/participation/{session}/cancel",
        headers=headers,
        json={"allocation_id": allocation_id, "authorized_amount": "500.00"},
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["opted_in"] is False
    assert db_session.scalar(select(StrategyVersion)) is not None


def test_paper_reconciliation_matches_ledger(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    client.get("/paper/account", headers=headers)
    response = client.post("/paper/reconciliation", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert body["scope"] == "paper"
    assert body["status"] == "matched"
    assert body["break_count"] == 0
    assert body["live_brokerage"] is False


def test_activity_lists_opening_simulated_deposit(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    client.get("/paper/account", headers=headers)
    activity = client.get("/paper/activity", headers=headers)
    assert activity.status_code == 200
    kinds = {item["kind"] for item in activity.json()["items"]}
    assert "simulated_deposit" in kinds

from datetime import date
from decimal import Decimal

from fastapi.testclient import TestClient

from app.market.store import bar_on_date
from tests.conftest import auth_header


SESSION = date(2026, 12, 23)


def _register(client: TestClient, email: str) -> dict[str, str]:
    response = client.post(
        "/auth/register",
        json={"email": email, "password": "Practice123!", "display_name": email.split("@")[0]},
    )
    assert response.status_code == 201, response.text
    token = client.cookies.get("cjc_session")
    assert token
    return {"Authorization": f"Bearer {token}"}


def test_practice_session_is_labeled_simulated(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    response = client.get("/practice/session", headers=headers)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["session_date"] == SESSION.isoformat()
    assert body["live_trading_enabled"] is False
    assert body["environment"] == "simulated"
    assert "synthetic" in body["market_data_label"].lower()
    assert "pooled" in body["disclaimer"].lower()


def test_join_uses_own_practice_balance_and_result_is_individual(client: TestClient, db_session):
    first = auth_header(client, "user@cjc.local", "UserDev123!")
    second = _register(client, "second@cjc.local")

    before_first = Decimal(client.get("/paper/account", headers=first).json()["balance"]["cash_usd"])
    before_second = Decimal(client.get("/paper/account", headers=second).json()["balance"]["cash_usd"])

    idle = client.get(f"/participation/{SESSION.isoformat()}/practice", headers=second)
    assert idle.status_code == 200, idle.text
    assert idle.json()["status"] == "not_joined"
    assert idle.json()["joined"] is False

    joined = client.post(f"/participation/{SESSION.isoformat()}/join", headers=first)
    assert joined.status_code == 200, joined.text
    body = joined.json()
    assert body["status"] == "pending"
    assert body["joined"] is True
    assert body["live_trading_enabled"] is False
    assert body["pooled"] is False
    assert "simulated" in body["label"].lower()
    assert "practice" in body["join_label"].lower()

    after_join_first = Decimal(client.get("/paper/account", headers=first).json()["balance"]["cash_usd"])
    after_join_second = Decimal(client.get("/paper/account", headers=second).json()["balance"]["cash_usd"])
    assert after_join_first < before_first
    assert after_join_second == before_second

    still_idle = client.get(f"/participation/{SESSION.isoformat()}/result", headers=second)
    assert still_idle.status_code == 200
    assert still_idle.json()["status"] == "not_joined"
    assert still_idle.json()["result"] is None
    assert Decimal(client.get("/paper/account", headers=second).json()["balance"]["cash_usd"]) == before_second

    result = client.get(f"/participation/{SESSION.isoformat()}/result", headers=first)
    assert result.status_code == 200, result.text
    settled = result.json()
    assert settled["status"] == "settled"
    assert settled["result"] is not None
    bar = bar_on_date(db_session, "SPY", SESSION)
    assert bar is not None
    assert Decimal(settled["result"]["entry_price"]) == Decimal(bar.open)
    assert Decimal(settled["result"]["exit_price"]) == Decimal(bar.close)
    assert "simulated" in settled["result"]["label"].lower()
    assert "guaranteed" not in settled["result"]["label"].lower() or "not a guaranteed" in settled["label"].lower()

    replay = client.get(f"/participation/{SESSION.isoformat()}/result", headers=first)
    assert replay.status_code == 200
    assert replay.json()["result"]["practice_pnl"] == settled["result"]["practice_pnl"]

    portfolio = client.get("/portfolio", headers=first).json()
    assert portfolio["live_trading_enabled"] is False
    assert portfolio["positions"] == []


def test_no_join_leaves_practice_capital_unused(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    before = client.get("/portfolio", headers=headers).json()
    result = client.get(f"/participation/{SESSION.isoformat()}/result", headers=headers)
    assert result.status_code == 200
    assert result.json()["status"] == "not_joined"
    after = client.get("/portfolio", headers=headers).json()
    assert after["cash_usd"] == before["cash_usd"]
    assert after["positions"] == before["positions"]


def test_cancel_before_result_restores_own_practice_cash(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    before = Decimal(client.get("/paper/account", headers=headers).json()["balance"]["cash_usd"])
    joined = client.post(f"/participation/{SESSION.isoformat()}/join", headers=headers)
    assert joined.status_code == 200, joined.text
    allocation_id = joined.json()["allocation_id"]
    cancelled = client.post(
        f"/participation/{SESSION.isoformat()}/cancel",
        headers=headers,
        json={"allocation_id": allocation_id, "authorized_amount": joined.json()["authorized_amount"]},
    )
    assert cancelled.status_code == 200, cancelled.text
    assert cancelled.json()["opted_in"] is False
    after = Decimal(client.get("/paper/account", headers=headers).json()["balance"]["cash_usd"])
    assert after == before
    status = client.get(f"/participation/{SESSION.isoformat()}/practice", headers=headers)
    assert status.json()["status"] == "cancelled"


def test_practice_join_does_not_create_a_company_pool(client: TestClient):
    first = auth_header(client, "user@cjc.local", "UserDev123!")
    second = _register(client, "third@cjc.local")
    client.post(f"/participation/{SESSION.isoformat()}/join", headers=first)
    client.post(f"/participation/{SESSION.isoformat()}/join", headers=second)
    first_result = client.get(f"/participation/{SESSION.isoformat()}/result", headers=first).json()
    second_result = client.get(f"/participation/{SESSION.isoformat()}/result", headers=second).json()
    assert first_result["status"] == "settled"
    assert second_result["status"] == "settled"
    first_cash = Decimal(client.get("/paper/account", headers=first).json()["balance"]["cash_usd"])
    second_cash = Decimal(client.get("/paper/account", headers=second).json()["balance"]["cash_usd"])
    assert first_cash != Decimal("0")
    assert second_cash != Decimal("0")
    assert first_result["cash_usd"] == str(first_cash)
    assert second_result["cash_usd"] == str(second_cash)

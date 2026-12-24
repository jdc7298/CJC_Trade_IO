from fastapi.testclient import TestClient

from tests.conftest import auth_header


def test_customer_cannot_open_staff_desk(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    response = client.get("/staff/strategies", headers=headers)
    assert response.status_code == 403


def test_staff_strategy_lifecycle(client: TestClient):
    headers = auth_header(client, "admin@cjc.local", "AdminDev123!")
    created = client.post(
        "/staff/strategies",
        headers=headers,
        json={
            "name": "Staff Draft Overlay",
            "description": "Simulated draft for review.",
            "rules_ref": "Paper only.",
        },
    )
    assert created.status_code == 200, created.text
    strategy_id = created.json()["id"]
    assert created.json()["status"] == "draft"
    assert created.json()["live_eligible"] is False

    submitted = client.post(f"/staff/strategies/{strategy_id}/submit", headers=headers)
    assert submitted.status_code == 200
    assert submitted.json()["status"] == "in_validation"

    approved = client.post(f"/staff/strategies/{strategy_id}/approve", headers=headers)
    assert approved.status_code == 200
    assert approved.json()["status"] == "approved"

    published = client.post(f"/staff/strategies/{strategy_id}/publish", headers=headers)
    assert published.status_code == 200
    assert published.json()["status"] == "paper_eligible"

    suspended = client.post(f"/staff/strategies/{strategy_id}/suspend", headers=headers)
    assert suspended.status_code == 200
    assert suspended.json()["status"] == "suspended"
    assert suspended.json()["live_eligible"] is False


def test_staff_cannot_move_customer_money_or_place_live_orders(client: TestClient, db_session):
    from tests.conftest import get_user

    headers = auth_header(client, "admin@cjc.local", "AdminDev123!")
    customer = get_user(db_session, "user@cjc.local")
    money = client.post(f"/staff/customers/{customer.id}/paper-deposits", headers=headers)
    assert money.status_code == 403
    live = client.post("/staff/live-orders", headers=headers)
    assert live.status_code == 403


def test_staff_risk_performance_and_audit(client: TestClient):
    headers = auth_header(client, "admin@cjc.local", "AdminDev123!")
    risk = client.get("/staff/risk", headers=headers)
    assert risk.status_code == 200
    assert risk.json()["live_trading_enabled"] is False
    assert "cannot move customer money" in risk.json()["label"].lower()

    performance = client.get("/staff/performance", headers=headers)
    assert performance.status_code == 200
    assert performance.json()["live_results"] is None
    assert "paper" in performance.json()["label"].lower()

    audit = client.get("/staff/audit", headers=headers)
    assert audit.status_code == 200
    assert isinstance(audit.json(), list)

from fastapi.testclient import TestClient

from app.models import User
from app.security import verify_password
from tests.conftest import get_user, login


def test_register_creates_customer_and_hashes_password(client: TestClient, db_session):
    response = client.post(
        "/auth/register",
        json={
            "email": "new.user@cjc.local",
            "password": "LongEnough1!",
            "display_name": "New User",
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["user"]["role"] == "customer"
    assert body["user"]["email"] == "new.user@cjc.local"
    assert "account.read_self" in body["user"]["permissions"]
    assert "admin.users.read" not in body["user"]["permissions"]

    stored = get_user(db_session, "new.user@cjc.local")
    assert stored.password_hash != "LongEnough1!"
    assert verify_password("LongEnough1!", stored.password_hash)


def test_login_and_me(client: TestClient):
    login(client, "user@cjc.local", "UserDev123!")
    me = client.get("/auth/me")
    assert me.status_code == 200
    assert me.json()["email"] == "user@cjc.local"
    assert me.json()["role"] == "customer"


def test_login_rejects_wrong_password(client: TestClient):
    response = client.post(
        "/auth/login",
        json={"email": "user@cjc.local", "password": "wrong-password"},
    )
    assert response.status_code == 401


def test_me_requires_authentication(client: TestClient):
    response = client.get("/auth/me")
    assert response.status_code == 401


def test_logout_clears_session(client: TestClient):
    login(client, "user@cjc.local", "UserDev123!")
    assert client.get("/auth/me").status_code == 200
    logout = client.post("/auth/logout")
    assert logout.status_code == 200
    assert client.get("/auth/me").status_code == 401


def test_passwords_are_not_stored_in_plaintext(db_session):
    user: User = get_user(db_session, "admin@cjc.local")
    assert user.password_hash.startswith("$2")
    assert "AdminDev123!" not in user.password_hash

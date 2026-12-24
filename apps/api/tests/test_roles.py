from fastapi.testclient import TestClient

from tests.conftest import auth_header, get_user


def test_customer_cannot_list_users(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    response = client.get("/admin/users", headers=headers)
    assert response.status_code == 403


def test_admin_can_list_users(client: TestClient):
    headers = auth_header(client, "admin@cjc.local", "AdminDev123!")
    response = client.get("/admin/users", headers=headers)
    assert response.status_code == 200
    emails = {row["email"] for row in response.json()}
    assert "admin@cjc.local" in emails
    assert "user@cjc.local" in emails


def test_customer_cannot_change_roles(client: TestClient, db_session):
    target = get_user(db_session, "user@cjc.local")
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    response = client.patch(
        f"/admin/users/{target.id}",
        headers=headers,
        json={"role": "admin"},
    )
    assert response.status_code == 403


def test_admin_can_promote_customer(client: TestClient, db_session):
    target = get_user(db_session, "user@cjc.local")
    headers = auth_header(client, "admin@cjc.local", "AdminDev123!")
    response = client.patch(
        f"/admin/users/{target.id}",
        headers=headers,
        json={"role": "admin"},
    )
    assert response.status_code == 200
    assert response.json()["role"] == "admin"
    assert "admin.users.read" in response.json()["permissions"]


def test_unauthenticated_admin_access_is_rejected(client: TestClient):
    response = client.get("/admin/users")
    assert response.status_code == 401


def test_admin_can_read_audit_log(client: TestClient):
    headers = auth_header(client, "admin@cjc.local", "AdminDev123!")
    client.post("/auth/login", json={"email": "user@cjc.local", "password": "UserDev123!"})
    response = client.get("/admin/audit", headers=headers)
    assert response.status_code == 200
    assert isinstance(response.json(), list)

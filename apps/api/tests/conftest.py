import os

os.environ["APP_ENV"] = "test"
os.environ["SEED_ON_STARTUP"] = "false"
os.environ["LIVE_TRADING_ENABLED"] = "false"
os.environ["AI_PROVIDER"] = "stub"
os.environ.setdefault(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://cjc:cjc_local_dev@127.0.0.1:5432/cjc_trade_test",
)
os.environ.setdefault("JWT_SECRET", "test-only-secret-not-for-production")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.config import get_settings
from app.db import Base, SessionLocal, engine, init_db
from app.main import app
from app.finance.strategies import seed_sample_strategy
from app.market.store import ingest_synthetic_bars
from app.models import User
from app.roles import Role
from app.seed import ensure_user

get_settings.cache_clear()


@pytest.fixture(autouse=True)
def reset_database():
    init_db()
    db = SessionLocal()
    try:
        db.execute(
            text(
                "TRUNCATE reconciliation_breaks, reconciliation_runs, participation_days, strategy_allocations, strategy_versions, strategies, paper_fills, paper_orders, ledger_entries, ledger_transactions, ledger_accounts, paper_accounts, research_artifacts, market_bars, instruments, audit_events, simulated_accounts, users "
                "RESTART IDENTITY CASCADE"
            )
        )
        db.commit()
        ensure_user(
            db,
            email="admin@cjc.local",
            password="AdminDev123!",
            display_name="Local Admin",
            role=Role.ADMIN,
        )
        ensure_user(
            db,
            email="user@cjc.local",
            password="UserDev123!",
            display_name="Local User",
            role=Role.CUSTOMER,
        )
        ingest_synthetic_bars(db)
        seed_sample_strategy(db)
        db.commit()
    finally:
        db.close()
    yield
    db = SessionLocal()
    try:
        db.execute(
            text(
                "TRUNCATE reconciliation_breaks, reconciliation_runs, participation_days, strategy_allocations, strategy_versions, strategies, paper_fills, paper_orders, ledger_entries, ledger_transactions, ledger_accounts, paper_accounts, research_artifacts, market_bars, instruments, audit_events, simulated_accounts, users "
                "RESTART IDENTITY CASCADE"
            )
        )
        db.commit()
    finally:
        db.close()


@pytest.fixture
def client() -> TestClient:
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def db_session():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def login(client: TestClient, email: str, password: str) -> dict:
    response = client.post("/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200, response.text
    return response.json()


def auth_header(client: TestClient, email: str, password: str) -> dict[str, str]:
    client.post("/auth/login", json={"email": email, "password": password})
    token = client.cookies.get("cjc_session")
    assert token
    return {"Authorization": f"Bearer {token}"}


def get_user(db_session, email: str) -> User:
    from sqlalchemy import select

    user = db_session.scalar(select(User).where(User.email == email))
    assert user is not None
    return user

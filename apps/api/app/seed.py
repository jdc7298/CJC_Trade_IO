from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.finance.ledger import ensure_paper_account, sync_simulated_snapshot
from app.finance.strategies import seed_sample_strategy
from app.models import SimulatedAccount, User
from app.roles import Role
from app.security import hash_password


def ensure_user(
    db: Session,
    *,
    email: str,
    password: str,
    display_name: str,
    role: str,
) -> User:
    user = db.scalar(select(User).where(User.email == email.lower()))
    if user is None:
        user = User(
            email=email.lower(),
            display_name=display_name,
            password_hash=hash_password(password),
            role=role,
            is_active=True,
        )
        db.add(user)
        db.flush()
    if user.simulated_account is None:
        db.add(SimulatedAccount(user_id=user.id, cash_usd=Decimal("100000.00")))
        db.flush()
    paper = ensure_paper_account(db, user)
    sync_simulated_snapshot(db, user, paper)
    return user


def seed_development_users(db: Session) -> None:
    settings = get_settings()
    ensure_user(
        db,
        email=settings.seed_admin_email,
        password=settings.seed_admin_password,
        display_name="Local Admin",
        role=Role.ADMIN,
    )
    ensure_user(
        db,
        email=settings.seed_user_email,
        password=settings.seed_user_password,
        display_name="Local User",
        role=Role.CUSTOMER,
    )
    seed_sample_strategy(db)
    db.commit()

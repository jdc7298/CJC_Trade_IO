from datetime import date
from decimal import Decimal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.finance.ledger import LedgerError, cash_balance, ensure_paper_account
from app.models import ParticipationDay, Strategy, StrategyAllocation, StrategyVersion, User, utcnow

SAMPLE_STRATEGY_NAME = "Sample Trend Overlay"


def seed_sample_strategy(db: Session) -> Strategy:
    strategy = db.scalar(select(Strategy).where(Strategy.name == SAMPLE_STRATEGY_NAME))
    if strategy is None:
        strategy = Strategy(
            name=SAMPLE_STRATEGY_NAME,
            description=(
                "Simulated sample strategy for paper participation. Past or paper results "
                "do not predict future results. Live eligibility is disabled."
            ),
            status="paper_eligible",
            live_eligible=False,
        )
        db.add(strategy)
        db.flush()
        db.add(
            StrategyVersion(
                strategy_id=strategy.id,
                version=1,
                rules_ref="Hold sample ETF exposure within allocated simulated capital after daily opt-in.",
            )
        )
        db.flush()
    return strategy


def list_paper_strategies(db: Session) -> list[dict]:
    seed_sample_strategy(db)
    rows = db.scalars(select(Strategy).where(Strategy.status == "paper_eligible")).all()
    result = []
    for strategy in rows:
        version = db.scalar(
            select(StrategyVersion)
            .where(StrategyVersion.strategy_id == strategy.id)
            .order_by(StrategyVersion.version.desc())
        )
        result.append(
            {
                "id": str(strategy.id),
                "name": strategy.name,
                "description": strategy.description,
                "status": strategy.status,
                "live_eligible": False,
                "version_id": str(version.id) if version else None,
                "label": "PAPER STRATEGY — not live eligible",
                "disclaimer": "No guaranteed returns. Participation is voluntary.",
            }
        )
    return result


def allocate(
    db: Session,
    user: User,
    *,
    strategy_version_id: UUID,
    max_capital: Decimal,
    risk_limit_fraction: Decimal,
) -> StrategyAllocation:
    paper = ensure_paper_account(db, user)
    version = db.get(StrategyVersion, strategy_version_id)
    if version is None:
        raise LedgerError("Strategy version not found.")
    strategy = db.get(Strategy, version.strategy_id)
    if strategy is None or strategy.status != "paper_eligible":
        raise LedgerError("Strategy is not paper eligible.")
    cash = cash_balance(db, paper)
    if max_capital <= 0 or max_capital > cash:
        raise LedgerError("Allocation cannot exceed available simulated cash.")
    allocation = StrategyAllocation(
        user_id=user.id,
        paper_account_id=paper.id,
        strategy_version_id=version.id,
        max_capital=max_capital,
        risk_limit_fraction=risk_limit_fraction,
        status="active",
    )
    db.add(allocation)
    db.flush()
    return allocation


def opt_in(db: Session, user: User, allocation_id: UUID, session_date: date, amount: Decimal) -> ParticipationDay:
    allocation = db.get(StrategyAllocation, allocation_id)
    if allocation is None or allocation.user_id != user.id:
        raise LedgerError("Allocation not found.")
    if amount <= 0 or amount > allocation.max_capital:
        raise LedgerError("Authorized amount must be within the allocation.")
    existing = db.scalar(
        select(ParticipationDay).where(
            ParticipationDay.allocation_id == allocation.id,
            ParticipationDay.session_date == session_date,
        )
    )
    if existing is not None:
        existing.opted_in = True
        existing.authorized_amount = amount
        existing.cancelled_at = None
        db.flush()
        return existing
    day = ParticipationDay(
        allocation_id=allocation.id,
        session_date=session_date,
        opted_in=True,
        authorized_amount=amount,
    )
    db.add(day)
    db.flush()
    return day


def list_participation(db: Session, user: User, session_date: date) -> list[dict]:
    allocations = db.scalars(select(StrategyAllocation).where(StrategyAllocation.user_id == user.id)).all()
    result = []
    for allocation in allocations:
        day = db.scalar(
            select(ParticipationDay).where(
                ParticipationDay.allocation_id == allocation.id,
                ParticipationDay.session_date == session_date,
            )
        )
        result.append(
            {
                "allocation_id": str(allocation.id),
                "session_date": session_date.isoformat(),
                "opted_in": bool(day.opted_in) if day is not None else False,
                "authorized_amount": str(day.authorized_amount) if day is not None else None,
                "label": (
                    "VOLUNTARY SIMULATED OPT-IN — capital stays in the paper account"
                    if day is not None and day.opted_in
                    else "NOT OPTED IN — simulated participation is optional"
                ),
            }
        )
    return result


def cancel_opt_in(db: Session, user: User, allocation_id: UUID, session_date: date) -> ParticipationDay:
    allocation = db.get(StrategyAllocation, allocation_id)
    if allocation is None or allocation.user_id != user.id:
        raise LedgerError("Allocation not found.")
    day = db.scalar(
        select(ParticipationDay).where(
            ParticipationDay.allocation_id == allocation.id,
            ParticipationDay.session_date == session_date,
        )
    )
    if day is None:
        raise LedgerError("No opt-in exists for that session.")
    day.opted_in = False
    day.cancelled_at = utcnow()
    db.flush()
    return day

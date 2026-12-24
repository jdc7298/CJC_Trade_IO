from decimal import Decimal
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.finance.ledger import LedgerError
from app.models import (
    PaperFill,
    PaperOrder,
    ParticipationDay,
    ReconciliationRun,
    Strategy,
    StrategyAllocation,
    StrategyVersion,
    User,
)

ALLOWED_TRANSITIONS = {
    "draft": {"in_validation"},
    "in_validation": {"approved", "draft"},
    "approved": {"paper_eligible"},
    "paper_eligible": {"suspended"},
    "suspended": {"paper_eligible", "retired"},
}


def create_draft(db: Session, *, name: str, description: str, rules_ref: str) -> Strategy:
    existing = db.scalar(select(Strategy).where(Strategy.name == name))
    if existing is not None:
        raise LedgerError("A strategy with that name already exists.")
    strategy = Strategy(
        name=name,
        description=description,
        status="draft",
        live_eligible=False,
    )
    db.add(strategy)
    db.flush()
    db.add(StrategyVersion(strategy_id=strategy.id, version=1, rules_ref=rules_ref))
    db.flush()
    return strategy


def transition(db: Session, strategy_id: UUID, target: str) -> Strategy:
    strategy = db.get(Strategy, strategy_id)
    if strategy is None:
        raise LedgerError("Strategy not found.")
    allowed = ALLOWED_TRANSITIONS.get(strategy.status, set())
    if target not in allowed:
        raise LedgerError(f"Cannot move strategy from {strategy.status} to {target}.")
    strategy.status = target
    strategy.live_eligible = False
    db.flush()
    return strategy


def list_all_strategies(db: Session) -> list[dict]:
    rows = db.scalars(select(Strategy).order_by(Strategy.created_at.asc())).all()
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
                "rules_ref": version.rules_ref if version else "",
                "label": "PAPER / STAFF STRATEGY RECORD — live eligibility disabled",
            }
        )
    return result


def paper_performance(db: Session) -> dict:
    fills = db.scalar(select(func.count()).select_from(PaperFill)) or 0
    orders = db.scalar(select(func.count()).select_from(PaperOrder)) or 0
    return {
        "environment": "simulated",
        "label": "PAPER PERFORMANCE — not live results and not a promise of future returns",
        "paper_orders": orders,
        "paper_fills": fills,
        "live_results": None,
    }


def participation_blotter(db: Session) -> list[dict]:
    rows = db.scalars(select(ParticipationDay).order_by(ParticipationDay.session_date.desc())).all()
    blotter = []
    for day in rows:
        allocation = db.get(StrategyAllocation, day.allocation_id)
        user = db.get(User, allocation.user_id) if allocation else None
        blotter.append(
            {
                "session_date": day.session_date.isoformat(),
                "opted_in": day.opted_in,
                "authorized_amount": str(day.authorized_amount),
                "customer_email": user.email if user else None,
                "label": "SIMULATED PARTICIPATION — not a transfer of customer funds",
            }
        )
    return blotter


def risk_view(db: Session) -> dict:
    allocations = db.scalars(select(StrategyAllocation)).all()
    total = sum((row.max_capital for row in allocations), Decimal("0"))
    runs = db.scalars(select(ReconciliationRun).order_by(ReconciliationRun.as_of.desc()).limit(20)).all()
    return {
        "environment": "simulated",
        "label": "SIMULATED RISK VIEW — staff cannot move customer money or place live orders",
        "allocation_count": len(allocations),
        "allocated_simulated_capital": str(total),
        "live_trading_enabled": False,
        "recent_reconciliations": [
            {
                "id": str(run.id),
                "status": run.status,
                "break_count": run.break_count,
                "scope": run.scope,
            }
            for run in runs
        ],
    }

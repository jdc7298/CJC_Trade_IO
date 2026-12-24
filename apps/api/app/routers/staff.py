from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.db import get_db
from app.deps import require_permission
from app.finance.ledger import LedgerError
from app.finance.staff import (
    create_draft,
    list_all_strategies,
    paper_performance,
    participation_blotter,
    risk_view,
    transition,
)
from app.models import AuditEvent, User
from app.schemas import AuditEventPublic

router = APIRouter(prefix="/staff", tags=["staff"])


class DraftRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str = ""
    rules_ref: str = ""


def _strategy_payload(strategy) -> dict:
    return {
        "id": str(strategy.id),
        "name": strategy.name,
        "status": strategy.status,
        "live_eligible": False,
        "label": "PAPER / STAFF STRATEGY RECORD — live eligibility disabled",
    }


@router.get("/strategies")
def staff_strategies(
    db: Session = Depends(get_db),
    staff: User = Depends(require_permission("staff.strategies.write")),
) -> list[dict]:
    del staff
    return list_all_strategies(db)


@router.post("/strategies")
def staff_create_draft(
    payload: DraftRequest,
    db: Session = Depends(get_db),
    staff: User = Depends(require_permission("staff.strategies.write")),
) -> dict:
    try:
        strategy = create_draft(
            db, name=payload.name, description=payload.description, rules_ref=payload.rules_ref
        )
        record_audit(db, "staff.strategy.draft", f"Drafted {strategy.name}", staff.id)
        db.commit()
    except LedgerError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return _strategy_payload(strategy)


@router.post("/strategies/{strategy_id}/submit")
def staff_submit(
    strategy_id: UUID,
    db: Session = Depends(get_db),
    staff: User = Depends(require_permission("staff.strategies.write")),
) -> dict:
    return _transition(db, staff, strategy_id, "in_validation", "staff.strategy.submit")


@router.post("/strategies/{strategy_id}/approve")
def staff_approve(
    strategy_id: UUID,
    db: Session = Depends(get_db),
    staff: User = Depends(require_permission("staff.strategies.write")),
) -> dict:
    return _transition(db, staff, strategy_id, "approved", "staff.strategy.approve")


@router.post("/strategies/{strategy_id}/publish")
def staff_publish(
    strategy_id: UUID,
    db: Session = Depends(get_db),
    staff: User = Depends(require_permission("staff.strategies.write")),
) -> dict:
    return _transition(db, staff, strategy_id, "paper_eligible", "staff.strategy.publish")


@router.post("/strategies/{strategy_id}/suspend")
def staff_suspend(
    strategy_id: UUID,
    db: Session = Depends(get_db),
    staff: User = Depends(require_permission("staff.strategies.write")),
) -> dict:
    return _transition(db, staff, strategy_id, "suspended", "staff.strategy.suspend")


def _transition(db: Session, staff: User, strategy_id: UUID, target: str, action: str) -> dict:
    try:
        strategy = transition(db, strategy_id, target)
        record_audit(db, action, f"{strategy.name} -> {strategy.status}", staff.id)
        db.commit()
    except LedgerError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return _strategy_payload(strategy)


@router.get("/performance")
def staff_performance(
    db: Session = Depends(get_db),
    staff: User = Depends(require_permission("staff.risk.read")),
) -> dict:
    del staff
    return paper_performance(db)


@router.get("/participation")
def staff_participation(
    db: Session = Depends(get_db),
    staff: User = Depends(require_permission("staff.participation.read")),
) -> list[dict]:
    del staff
    return participation_blotter(db)


@router.get("/risk")
def staff_risk(
    db: Session = Depends(get_db),
    staff: User = Depends(require_permission("staff.risk.read")),
) -> dict:
    del staff
    return risk_view(db)


@router.get("/audit", response_model=list[AuditEventPublic])
def staff_audit(
    db: Session = Depends(get_db),
    staff: User = Depends(require_permission("admin.audit.read")),
) -> list[AuditEventPublic]:
    del staff
    events = db.scalars(select(AuditEvent).order_by(AuditEvent.created_at.desc()).limit(100)).all()
    return [AuditEventPublic.model_validate(event) for event in events]


@router.post("/customers/{user_id}/paper-deposits")
def staff_cannot_move_customer_money(
    user_id: UUID,
    staff: User = Depends(require_permission("staff.strategies.write")),
) -> None:
    del user_id, staff
    raise HTTPException(
        status_code=403,
        detail="Staff cannot move customer money. Simulated deposits stay customer-initiated.",
    )


@router.post("/live-orders")
def staff_cannot_place_live_orders(
    staff: User = Depends(require_permission("staff.strategies.write")),
) -> None:
    del staff
    raise HTTPException(status_code=403, detail="Live orders are disabled. Staff cannot place live orders.")

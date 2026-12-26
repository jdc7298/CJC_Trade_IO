from datetime import date
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.audit import record_audit
from app.balances import simulated_balance
from app.db import get_db
from app.deps import require_permission
from app.finance.ledger import (
    LedgerError,
    cash_balance,
    ensure_paper_account,
    list_activity,
    simulated_deposit,
    simulated_withdrawal,
    sync_simulated_snapshot,
)
from app.finance.portfolio import portfolio_view, submit_paper_order
from app.finance.practice import (
    cancel_practice_join,
    join_practice_trade,
    practice_session_view,
    practice_status,
    settle_practice_result,
)
from app.finance.reconcile import reconcile_paper_account
from app.finance.strategies import allocate, list_paper_strategies, list_participation, opt_in
from app.models import StrategyAllocation, User

router = APIRouter(tags=["paper"])


class AmountRequest(BaseModel):
    amount: str
    idempotency_key: str | None = None


class PaperOrderRequest(BaseModel):
    client_order_id: str = Field(min_length=1, max_length=80)
    symbol: str
    side: str
    quantity: str


class AllocationRequest(BaseModel):
    strategy_version_id: UUID
    max_capital: str
    risk_limit_fraction: str = "0.01"


class OptInRequest(BaseModel):
    allocation_id: UUID
    authorized_amount: str


def _idempotency(header_value: str | None, body_value: str | None, fallback: str) -> str:
    key = header_value or body_value or fallback
    if not key:
        raise HTTPException(status_code=400, detail="Idempotency key is required.")
    return key


@router.get("/paper/account")
def paper_account(
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.read_self")),
) -> dict:
    paper = ensure_paper_account(db, user)
    cash = sync_simulated_snapshot(db, user, paper)
    db.commit()
    balance = simulated_balance(cash)
    return {
        "environment": "simulated",
        "label": paper.label,
        "account_id": str(paper.id),
        "balance": balance.model_dump(),
        "live_trading_enabled": False,
        "brokerage_connected": False,
    }


@router.post("/paper/deposits")
def paper_deposit(
    payload: AmountRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.write_self")),
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
) -> dict:
    try:
        txn = simulated_deposit(
            db,
            user,
            Decimal(payload.amount),
            _idempotency(idempotency_key, payload.idempotency_key, ""),
        )
        record_audit(db, "paper.deposit", f"Simulated deposit {payload.amount}", user.id)
        db.commit()
    except LedgerError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    paper = ensure_paper_account(db, user)
    return {
        "transaction_id": str(txn.id),
        "kind": txn.kind,
        "label": "SIMULATED DEPOSIT — not a real deposit",
        "cash_usd": str(cash_balance(db, paper)),
        "environment": "simulated",
    }


@router.post("/paper/withdrawals")
def paper_withdrawal(
    payload: AmountRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.write_self")),
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
) -> dict:
    try:
        txn = simulated_withdrawal(
            db,
            user,
            Decimal(payload.amount),
            _idempotency(idempotency_key, payload.idempotency_key, ""),
        )
        record_audit(db, "paper.withdrawal", f"Simulated withdrawal {payload.amount}", user.id)
        db.commit()
    except LedgerError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    paper = ensure_paper_account(db, user)
    return {
        "transaction_id": str(txn.id),
        "kind": txn.kind,
        "status": "posted",
        "label": "SIMULATED WITHDRAWAL — not a real withdrawal",
        "cash_usd": str(cash_balance(db, paper)),
        "environment": "simulated",
    }


@router.get("/paper/activity")
def paper_activity(
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.read_self")),
) -> dict:
    paper = ensure_paper_account(db, user)
    db.commit()
    return {
        "environment": "simulated",
        "label": "SIMULATED ACTIVITY — not brokerage history",
        "items": [
            {
                "id": str(item.id),
                "kind": item.kind,
                "memo": item.memo,
                "recorded_at": item.recorded_at.isoformat(),
            }
            for item in list_activity(db, paper)
        ],
    }


@router.post("/paper/orders")
def paper_orders(
    payload: PaperOrderRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.write_self")),
) -> dict:
    try:
        result = submit_paper_order(
            db,
            user,
            client_order_id=payload.client_order_id,
            symbol=payload.symbol,
            side=payload.side,
            quantity=Decimal(payload.quantity),
        )
        record_audit(db, "paper.order", f"{payload.side} {payload.quantity} {payload.symbol}", user.id)
        db.commit()
        return result
    except (LedgerError, ValueError) as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/portfolio")
def portfolio(
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.read_self")),
) -> dict:
    view = portfolio_view(db, user)
    db.commit()
    return view


@router.get("/strategies")
def strategies(
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.read_self")),
) -> list[dict]:
    del user
    rows = list_paper_strategies(db)
    db.commit()
    return rows


@router.post("/allocations")
def create_allocation(
    payload: AllocationRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.write_self")),
) -> dict:
    try:
        allocation = allocate(
            db,
            user,
            strategy_version_id=payload.strategy_version_id,
            max_capital=Decimal(payload.max_capital),
            risk_limit_fraction=Decimal(payload.risk_limit_fraction),
        )
        db.commit()
    except LedgerError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {
        "id": str(allocation.id),
        "max_capital": str(allocation.max_capital),
        "status": allocation.status,
        "label": "SIMULATED ALLOCATION — not a transfer to the company",
        "environment": "simulated",
    }


@router.get("/allocations")
def list_allocations(
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.read_self")),
) -> list[dict]:
    from sqlalchemy import select

    rows = db.scalars(select(StrategyAllocation).where(StrategyAllocation.user_id == user.id)).all()
    return [
        {
            "id": str(row.id),
            "strategy_version_id": str(row.strategy_version_id),
            "max_capital": str(row.max_capital),
            "risk_limit_fraction": str(row.risk_limit_fraction),
            "status": row.status,
            "label": "SIMULATED ALLOCATION — not a transfer to the company",
        }
        for row in rows
    ]


@router.get("/practice/session")
def practice_session(
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.read_self")),
) -> dict:
    del user
    try:
        view = practice_session_view(db)
        db.commit()
        return view
    except LedgerError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/participation/{session_date}")
def participation_status(
    session_date: date,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.read_self")),
) -> dict:
    items = list_participation(db, user, session_date)
    return {
        "session_date": session_date.isoformat(),
        "items": items,
        "label": "SIMULATED PARTICIPATION STATUS — not a live trading session",
        "live_trading_enabled": False,
    }


@router.post("/participation/{session_date}/join")
def participation_join(
    session_date: date,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.write_self")),
) -> dict:
    try:
        view = join_practice_trade(db, user, session_date)
        record_audit(db, "practice.join", f"Joined sample practice session {session_date.isoformat()}", user.id)
        db.commit()
        return view
    except LedgerError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.get("/participation/{session_date}/practice")
def participation_practice(
    session_date: date,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.read_self")),
) -> dict:
    view = practice_status(db, user, session_date)
    db.commit()
    return view


@router.get("/participation/{session_date}/result")
def participation_result(
    session_date: date,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.read_self")),
) -> dict:
    try:
        view = settle_practice_result(db, user, session_date)
        db.commit()
        return view
    except LedgerError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/participation/{session_date}/opt-in")
def participation_opt_in(
    session_date: date,
    payload: OptInRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.write_self")),
) -> dict:
    try:
        day = opt_in(db, user, payload.allocation_id, session_date, Decimal(payload.authorized_amount))
        db.commit()
    except LedgerError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {
        "id": str(day.id),
        "session_date": day.session_date.isoformat(),
        "opted_in": day.opted_in,
        "authorized_amount": str(day.authorized_amount),
        "label": "VOLUNTARY SIMULATED OPT-IN — capital stays in the paper account",
    }


@router.post("/participation/{session_date}/cancel")
def participation_cancel(
    session_date: date,
    payload: OptInRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.write_self")),
) -> dict:
    try:
        day = cancel_practice_join(db, user, payload.allocation_id, session_date)
        db.commit()
    except LedgerError as exc:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {
        "id": str(day.id),
        "session_date": day.session_date.isoformat(),
        "opted_in": day.opted_in,
        "label": "SIMULATED OPT-IN CANCELLED",
    }


@router.post("/paper/reconciliation")
def paper_reconciliation(
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("paper.read_self")),
) -> dict:
    result = reconcile_paper_account(db, user)
    db.commit()
    return result

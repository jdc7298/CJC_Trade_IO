from decimal import Decimal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    LedgerAccount,
    LedgerEntry,
    LedgerTransaction,
    PaperAccount,
    SimulatedAccount,
    User,
)

SIMULATED_ACCOUNT_LABEL = "SIMULATED PAPER ACCOUNT — not a brokerage account"
OPENING_CASH = Decimal("100000.00")


class LedgerError(ValueError):
    pass


def _money(value: Decimal) -> Decimal:
    return Decimal(value).quantize(Decimal("0.01"))


def get_paper_account(db: Session, user_id: UUID) -> PaperAccount | None:
    return db.scalar(select(PaperAccount).where(PaperAccount.user_id == user_id))


def _ledger_account(db: Session, paper_account_id: UUID, code: str, currency: str = "USD") -> LedgerAccount:
    account = db.scalar(
        select(LedgerAccount).where(
            LedgerAccount.paper_account_id == paper_account_id,
            LedgerAccount.code == code,
        )
    )
    if account is None:
        account = LedgerAccount(
            paper_account_id=paper_account_id,
            code=code,
            currency_or_instrument=currency,
        )
        db.add(account)
        db.flush()
    return account


def ensure_paper_account(db: Session, user: User) -> PaperAccount:
    paper = get_paper_account(db, user.id)
    if paper is None:
        paper = PaperAccount(user_id=user.id, label=SIMULATED_ACCOUNT_LABEL)
        db.add(paper)
        db.flush()
        _ledger_account(db, paper.id, "cash")
        _ledger_account(db, paper.id, "clearing")
        _ledger_account(db, paper.id, "equity")
        post_transaction(
            db,
            paper,
            kind="simulated_deposit",
            idempotency_key=f"opening-{user.id}",
            memo="Opening simulated cash. Not a real deposit.",
            lines=[
                ("cash", OPENING_CASH, "debit"),
                ("clearing", OPENING_CASH, "credit"),
            ],
        )
    return paper


def cash_balance(db: Session, paper: PaperAccount) -> Decimal:
    cash = _ledger_account(db, paper.id, "cash")
    entries = db.scalars(select(LedgerEntry).where(LedgerEntry.ledger_account_id == cash.id)).all()
    total = Decimal("0.00")
    for entry in entries:
        if entry.direction == "debit":
            total += entry.amount
        else:
            total -= entry.amount
    return _money(total)


def sync_simulated_snapshot(db: Session, user: User, paper: PaperAccount) -> Decimal:
    cash = cash_balance(db, paper)
    snapshot = db.scalar(select(SimulatedAccount).where(SimulatedAccount.user_id == user.id))
    if snapshot is None:
        snapshot = SimulatedAccount(user_id=user.id, cash_usd=cash)
        db.add(snapshot)
    else:
        snapshot.cash_usd = cash
    db.flush()
    return cash


def post_transaction(
    db: Session,
    paper: PaperAccount,
    *,
    kind: str,
    idempotency_key: str,
    memo: str,
    lines: list[tuple[str, Decimal, str]],
) -> LedgerTransaction:
    existing = db.scalar(
        select(LedgerTransaction).where(
            LedgerTransaction.paper_account_id == paper.id,
            LedgerTransaction.idempotency_key == idempotency_key,
        )
    )
    if existing is not None:
        return existing

    debit = sum((amount for _, amount, direction in lines if direction == "debit"), Decimal("0"))
    credit = sum((amount for _, amount, direction in lines if direction == "credit"), Decimal("0"))
    if _money(debit) != _money(credit):
        raise LedgerError("Ledger transaction must balance to zero.")
    if any(amount <= 0 for _, amount, _ in lines):
        raise LedgerError("Ledger amounts must be positive.")

    txn = LedgerTransaction(
        paper_account_id=paper.id,
        kind=kind,
        idempotency_key=idempotency_key,
        memo=memo,
    )
    db.add(txn)
    db.flush()
    for code, amount, direction in lines:
        if direction not in {"debit", "credit"}:
            raise LedgerError("Direction must be debit or credit.")
        account = _ledger_account(db, paper.id, code)
        db.add(
            LedgerEntry(
                transaction_id=txn.id,
                ledger_account_id=account.id,
                amount=_money(amount),
                direction=direction,
            )
        )
    db.flush()
    return txn


def simulated_deposit(db: Session, user: User, amount: Decimal, idempotency_key: str) -> LedgerTransaction:
    paper = ensure_paper_account(db, user)
    amount = _money(amount)
    if amount <= 0:
        raise LedgerError("Simulated deposit must be positive.")
    txn = post_transaction(
        db,
        paper,
        kind="simulated_deposit",
        idempotency_key=idempotency_key,
        memo="SIMULATED DEPOSIT — not a bank or brokerage transfer",
        lines=[("cash", amount, "debit"), ("clearing", amount, "credit")],
    )
    sync_simulated_snapshot(db, user, paper)
    return txn


def simulated_withdrawal(db: Session, user: User, amount: Decimal, idempotency_key: str) -> LedgerTransaction:
    paper = ensure_paper_account(db, user)
    amount = _money(amount)
    if amount <= 0:
        raise LedgerError("Simulated withdrawal must be positive.")
    available = cash_balance(db, paper)
    if amount > available:
        raise LedgerError("Insufficient simulated cash for withdrawal.")
    txn = post_transaction(
        db,
        paper,
        kind="simulated_withdrawal",
        idempotency_key=idempotency_key,
        memo="SIMULATED WITHDRAWAL — not a bank or brokerage transfer",
        lines=[("clearing", amount, "debit"), ("cash", amount, "credit")],
    )
    sync_simulated_snapshot(db, user, paper)
    return txn


def list_activity(db: Session, paper: PaperAccount) -> list[LedgerTransaction]:
    return list(
        db.scalars(
            select(LedgerTransaction)
            .where(LedgerTransaction.paper_account_id == paper.id)
            .order_by(LedgerTransaction.recorded_at.desc())
        ).all()
    )

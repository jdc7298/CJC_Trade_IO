from sqlalchemy.orm import Session

from app.finance.ledger import cash_balance, ensure_paper_account
from app.finance.portfolio import portfolio_view
from app.models import ReconciliationBreak, ReconciliationRun, User


def reconcile_paper_account(db: Session, user: User) -> dict:
    paper = ensure_paper_account(db, user)
    ledger_cash = cash_balance(db, paper)
    snapshot_cash = user.simulated_account.cash_usd if user.simulated_account else None
    portfolio = portfolio_view(db, user)
    breaks: list[tuple[str, str, str]] = []
    if snapshot_cash is None or snapshot_cash != ledger_cash:
        breaks.append(("cash", str(snapshot_cash), str(ledger_cash)))
    if portfolio["cash_usd"] != str(ledger_cash):
        breaks.append(("portfolio_cash", portfolio["cash_usd"], str(ledger_cash)))

    run = ReconciliationRun(
        paper_account_id=paper.id,
        scope="paper",
        status="matched" if not breaks else "breaks",
        break_count=len(breaks),
    )
    db.add(run)
    db.flush()
    for field, internal, source in breaks:
        db.add(
            ReconciliationBreak(
                run_id=run.id,
                field=field,
                internal_value=internal,
                source_value=source,
                status="open",
            )
        )
    db.flush()
    return {
        "run_id": str(run.id),
        "scope": "paper",
        "status": run.status,
        "break_count": run.break_count,
        "ledger_cash": str(ledger_cash),
        "label": "SIMULATED RECONCILIATION — paper ledger only",
        "live_brokerage": False,
    }

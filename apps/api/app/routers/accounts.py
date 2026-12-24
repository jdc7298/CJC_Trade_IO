from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.balances import assert_not_presented_as_brokerage
from app.config import get_settings
from app.db import get_db
from app.deps import require_permission
from app.models import User
from app.providers.brokerage import get_brokerage_provider
from app.schemas import AccountOverview

router = APIRouter(prefix="/accounts", tags=["accounts"])


@router.get("/me", response_model=AccountOverview)
def my_account(
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("account.read_self")),
) -> AccountOverview:
    settings = get_settings()
    provider = get_brokerage_provider()
    from app.finance.ledger import ensure_paper_account, sync_simulated_snapshot

    paper = ensure_paper_account(db, user)
    simulated_cash = sync_simulated_snapshot(db, user, paper)
    db.commit()
    balance = provider.get_balance(user.id, simulated_cash)
    try:
        assert_not_presented_as_brokerage(balance)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)) from exc

    if balance.is_brokerage_balance or balance.source == "brokerage":
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Stub balances cannot be presented as brokerage balances.",
        )

    return AccountOverview(
        user_id=user.id,
        brokerage_connected=False,
        live_trading_enabled=settings.live_trading_enabled,
        balance=balance,
    )


@router.post("/live-orders")
def reject_live_orders(user: User = Depends(require_permission("account.read_self"))) -> None:
    del user
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Live trading is disabled. No brokerage orders can be submitted.",
    )

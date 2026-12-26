from datetime import date
from decimal import ROUND_DOWN, Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.finance.ledger import LedgerError, cash_balance, ensure_paper_account
from app.finance.portfolio import submit_paper_order
from app.finance.strategies import SAMPLE_STRATEGY_NAME, allocate, cancel_opt_in, opt_in, seed_sample_strategy
from app.market.labels import SYNTHETIC_DATA_LABEL
from app.market.store import bar_on_date, latest_bar
from app.models import PaperFill, PaperOrder, ParticipationDay, StrategyAllocation, StrategyVersion, User

PRACTICE_SYMBOL = "SPY"
TESTER_PRACTICE_AMOUNT = Decimal("1000.00")
PRACTICE_JOIN_LABEL = (
    "PRACTICE JOIN — you chose to participate today. Simulated capital stays in your own paper account."
)
PRACTICE_PENDING_LABEL = (
    "PRACTICE RESULT PENDING — come back later to see this day's simulated result. Not live trading and not real money."
)
PRACTICE_RESULT_LABEL = (
    "SIMULATED PRACTICE RESULT — not a live trade, not real money, and not a guaranteed return."
)
PRACTICE_UNUSED_LABEL = (
    "NOT JOINED — your simulated capital was unused for this sample session."
)


def buy_order_id(session_date: date) -> str:
    return f"practice-{session_date.isoformat()}-buy"


def sell_order_id(session_date: date) -> str:
    return f"practice-{session_date.isoformat()}-sell"


def cancel_order_id(session_date: date) -> str:
    return f"practice-{session_date.isoformat()}-cancel"


def latest_sample_session(db: Session) -> date:
    bar = latest_bar(db, PRACTICE_SYMBOL)
    if bar is None:
        raise LedgerError("No synthetic sample session is available.")
    return bar.session_date


def practice_session_view(db: Session) -> dict:
    session_date = latest_sample_session(db)
    return {
        "session_date": session_date.isoformat(),
        "symbol": PRACTICE_SYMBOL,
        "practice_amount": str(TESTER_PRACTICE_AMOUNT),
        "label": "SAMPLE PRACTICE SESSION — synthetic data, not live trading",
        "disclaimer": (
            "Tester practice amount is a disclosed sample size, not an approved minimum or maximum. "
            "Each person keeps their own simulated balance. Funds are not pooled."
        ),
        "live_trading_enabled": False,
        "environment": "simulated",
        "market_data_label": SYNTHETIC_DATA_LABEL,
    }


def _paper_order(db: Session, paper_account_id, client_order_id: str) -> tuple[PaperOrder, PaperFill] | None:
    order = db.scalar(
        select(PaperOrder).where(
            PaperOrder.paper_account_id == paper_account_id,
            PaperOrder.client_order_id == client_order_id,
        )
    )
    if order is None:
        return None
    fill = db.scalar(select(PaperFill).where(PaperFill.paper_order_id == order.id))
    if fill is None:
        return None
    return order, fill


def _session_bar(db: Session, session_date: date):
    bar = bar_on_date(db, PRACTICE_SYMBOL, session_date)
    if bar is None:
        raise LedgerError("No synthetic bar is available for that sample session.")
    return bar


def _allocation_for_user(db: Session, user: User) -> StrategyAllocation | None:
    return db.scalar(
        select(StrategyAllocation)
        .where(StrategyAllocation.user_id == user.id, StrategyAllocation.status == "active")
        .order_by(StrategyAllocation.created_at.desc())
    )


def _participation(db: Session, allocation_id, session_date: date) -> ParticipationDay | None:
    return db.scalar(
        select(ParticipationDay).where(
            ParticipationDay.allocation_id == allocation_id,
            ParticipationDay.session_date == session_date,
        )
    )


def _practice_amount(cash: Decimal) -> Decimal:
    amount = min(TESTER_PRACTICE_AMOUNT, cash)
    if amount <= 0:
        raise LedgerError("No simulated cash is available for a practice trade.")
    return amount.quantize(Decimal("0.01"))


def _quantity_for(amount: Decimal, price: Decimal) -> Decimal:
    quantity = (amount / price).quantize(Decimal("0.0001"), rounding=ROUND_DOWN)
    if quantity <= 0:
        raise LedgerError("Practice amount is too small for the synthetic sample price.")
    return quantity


def join_practice_trade(db: Session, user: User, session_date: date) -> dict:
    paper = ensure_paper_account(db, user)
    bar = _session_bar(db, session_date)
    existing_buy = _paper_order(db, paper.id, buy_order_id(session_date))
    existing_sell = _paper_order(db, paper.id, sell_order_id(session_date))
    if existing_sell is not None:
        raise LedgerError("This sample session already has a practice result.")
    if existing_buy is not None:
        return practice_status(db, user, session_date)

    strategy = seed_sample_strategy(db)
    version = db.scalar(
        select(StrategyVersion)
        .where(StrategyVersion.strategy_id == strategy.id)
        .order_by(StrategyVersion.version.desc())
    )
    if version is None:
        raise LedgerError("No paper-eligible strategy is published.")
    cash = cash_balance(db, paper)
    amount = _practice_amount(cash)
    allocation = _allocation_for_user(db, user)
    if allocation is None or allocation.max_capital < amount:
        allocation = allocate(
            db,
            user,
            strategy_version_id=version.id,
            max_capital=amount,
            risk_limit_fraction=Decimal("0.01"),
        )
    authorized = min(amount, allocation.max_capital)
    opt_in(db, user, allocation.id, session_date, authorized)
    quantity = _quantity_for(authorized, Decimal(bar.open))
    submit_paper_order(
        db,
        user,
        client_order_id=buy_order_id(session_date),
        symbol=PRACTICE_SYMBOL,
        side="buy",
        quantity=quantity,
        fill_price=Decimal(bar.open),
        liquidity_assumption="synthetic_session_open",
    )
    return practice_status(db, user, session_date)


def settle_practice_result(db: Session, user: User, session_date: date) -> dict:
    paper = ensure_paper_account(db, user)
    buy = _paper_order(db, paper.id, buy_order_id(session_date))
    sell = _paper_order(db, paper.id, sell_order_id(session_date))
    cancelled = _paper_order(db, paper.id, cancel_order_id(session_date))
    if buy is None:
        return practice_status(db, user, session_date)
    if sell is None and cancelled is None:
        bar = _session_bar(db, session_date)
        submit_paper_order(
            db,
            user,
            client_order_id=sell_order_id(session_date),
            symbol=PRACTICE_SYMBOL,
            side="sell",
            quantity=Decimal(buy[1].quantity),
            fill_price=Decimal(bar.close),
            liquidity_assumption="synthetic_session_close",
        )
    return practice_status(db, user, session_date)


def cancel_practice_join(db: Session, user: User, allocation_id, session_date: date) -> ParticipationDay:
    paper = ensure_paper_account(db, user)
    if _paper_order(db, paper.id, sell_order_id(session_date)) is not None:
        raise LedgerError("The practice result is already recorded. Cancel is closed for this sample session.")
    buy = _paper_order(db, paper.id, buy_order_id(session_date))
    cancelled = _paper_order(db, paper.id, cancel_order_id(session_date))
    if buy is not None and cancelled is None:
        submit_paper_order(
            db,
            user,
            client_order_id=cancel_order_id(session_date),
            symbol=PRACTICE_SYMBOL,
            side="sell",
            quantity=Decimal(buy[1].quantity),
            fill_price=Decimal(buy[1].price),
            liquidity_assumption="synthetic_session_open",
        )
    return cancel_opt_in(db, user, allocation_id, session_date)


def practice_status(db: Session, user: User, session_date: date) -> dict:
    paper = ensure_paper_account(db, user)
    allocation = _allocation_for_user(db, user)
    day = _participation(db, allocation.id, session_date) if allocation is not None else None
    buy = _paper_order(db, paper.id, buy_order_id(session_date))
    sell = _paper_order(db, paper.id, sell_order_id(session_date))
    cancelled = _paper_order(db, paper.id, cancel_order_id(session_date))
    cash = cash_balance(db, paper)
    joined = bool(day is not None and day.opted_in and buy is not None and cancelled is None)
    result = None
    status = "not_joined"
    label = PRACTICE_UNUSED_LABEL
    if cancelled is not None or (day is not None and not day.opted_in):
        status = "cancelled"
        label = "PRACTICE JOIN CANCELLED — simulated capital stayed in your own paper account."
    elif sell is not None and buy is not None:
        buy_notional = (Decimal(buy[1].quantity) * Decimal(buy[1].price)).quantize(Decimal("0.01"))
        sell_notional = (Decimal(sell[1].quantity) * Decimal(sell[1].price)).quantize(Decimal("0.01"))
        pnl = sell_notional - buy_notional
        status = "settled"
        label = PRACTICE_RESULT_LABEL
        result = {
            "symbol": PRACTICE_SYMBOL,
            "quantity": str(buy[1].quantity),
            "entry_price": str(buy[1].price),
            "exit_price": str(sell[1].price),
            "practice_pnl": str(pnl),
            "label": PRACTICE_RESULT_LABEL,
            "market_data_label": SYNTHETIC_DATA_LABEL,
        }
    elif joined:
        status = "pending"
        label = PRACTICE_PENDING_LABEL
    return {
        "session_date": session_date.isoformat(),
        "symbol": PRACTICE_SYMBOL,
        "joined": joined or status == "settled",
        "status": status,
        "authorized_amount": str(day.authorized_amount) if day is not None else None,
        "practice_amount": str(TESTER_PRACTICE_AMOUNT),
        "cash_usd": str(cash),
        "allocation_id": str(allocation.id) if allocation is not None else None,
        "result": result,
        "label": label,
        "join_label": PRACTICE_JOIN_LABEL,
        "environment": "simulated",
        "live_trading_enabled": False,
        "pooled": False,
        "disclaimer": (
            "Each person keeps their own simulated practice balance. This is not a company main account, "
            "not a live order, and not real money. No guaranteed returns."
        ),
        "strategy_name": SAMPLE_STRATEGY_NAME,
    }

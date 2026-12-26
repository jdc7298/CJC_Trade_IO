from decimal import Decimal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.finance.ledger import LedgerError, cash_balance, ensure_paper_account, post_transaction, sync_simulated_snapshot
from app.market.labels import SYNTHETIC_DATA_LABEL
from app.market.store import latest_bar
from app.market.validation import validate_symbol
from app.models import PaperFill, PaperOrder, User


def _positions(db: Session, paper_account_id: UUID) -> dict[str, dict]:
    orders = db.scalars(select(PaperOrder).where(PaperOrder.paper_account_id == paper_account_id)).all()
    positions: dict[str, dict] = {}
    for order in orders:
        fill = db.scalar(select(PaperFill).where(PaperFill.paper_order_id == order.id))
        if fill is None:
            continue
        pos = positions.setdefault(
            order.symbol,
            {"quantity": Decimal("0"), "cost": Decimal("0"), "realized": Decimal("0")},
        )
        qty = Decimal(fill.quantity)
        price = Decimal(fill.price)
        if order.side == "buy":
            pos["cost"] += qty * price
            pos["quantity"] += qty
        else:
            if qty > pos["quantity"]:
                raise LedgerError("Cannot sell more than the simulated position.")
            avg = (pos["cost"] / pos["quantity"]) if pos["quantity"] else Decimal("0")
            pos["realized"] += qty * (price - avg)
            pos["quantity"] -= qty
            pos["cost"] -= qty * avg
    return {symbol: pos for symbol, pos in positions.items() if pos["quantity"] != 0 or pos["realized"] != 0}


def submit_paper_order(
    db: Session,
    user: User,
    *,
    client_order_id: str,
    symbol: str,
    side: str,
    quantity: Decimal,
    fill_price: Decimal | None = None,
    liquidity_assumption: str = "synthetic_last_close",
) -> dict:
    paper = ensure_paper_account(db, user)
    cleaned = validate_symbol(symbol)
    side = side.lower()
    if side not in {"buy", "sell"}:
        raise LedgerError("Side must be buy or sell.")
    if quantity <= 0:
        raise LedgerError("Quantity must be positive.")

    existing = db.scalar(
        select(PaperOrder).where(
            PaperOrder.paper_account_id == paper.id,
            PaperOrder.client_order_id == client_order_id,
        )
    )
    if existing is not None:
        fill = db.scalar(select(PaperFill).where(PaperFill.paper_order_id == existing.id))
        return _order_view(existing, fill)

    if fill_price is not None:
        price = Decimal(fill_price)
        if price <= 0:
            raise LedgerError("Fill price must be positive.")
    else:
        bar = latest_bar(db, cleaned)
        if bar is None:
            raise LedgerError("No synthetic mark is available for this symbol.")
        price = Decimal(bar.close)
    notional = (quantity * price).quantize(Decimal("0.01"))
    cash = cash_balance(db, paper)
    positions = _positions(db, paper.id)
    held = positions.get(cleaned, {"quantity": Decimal("0")})["quantity"]

    if side == "buy" and notional > cash:
        raise LedgerError("Insufficient simulated cash for paper buy.")
    if side == "sell" and quantity > held:
        raise LedgerError("Insufficient simulated position for paper sell.")

    order = PaperOrder(
        paper_account_id=paper.id,
        client_order_id=client_order_id,
        symbol=cleaned,
        side=side,
        quantity=quantity,
        order_type="market",
        status="filled",
    )
    db.add(order)
    db.flush()
    fill = PaperFill(
        paper_order_id=order.id,
        quantity=quantity,
        price=price,
        liquidity_assumption=liquidity_assumption,
    )
    db.add(fill)

    if side == "buy":
        post_transaction(
            db,
            paper,
            kind="fill",
            idempotency_key=f"fill-{client_order_id}",
            memo=f"SIMULATED BUY {quantity} {cleaned} @ {price}",
            lines=[("equity", notional, "debit"), ("cash", notional, "credit")],
        )
    else:
        post_transaction(
            db,
            paper,
            kind="fill",
            idempotency_key=f"fill-{client_order_id}",
            memo=f"SIMULATED SELL {quantity} {cleaned} @ {price}",
            lines=[("cash", notional, "debit"), ("equity", notional, "credit")],
        )
    sync_simulated_snapshot(db, user, paper)
    db.flush()
    return _order_view(order, fill)


def _order_view(order: PaperOrder, fill: PaperFill | None) -> dict:
    return {
        "id": str(order.id),
        "client_order_id": order.client_order_id,
        "symbol": order.symbol,
        "side": order.side,
        "quantity": str(order.quantity),
        "status": order.status,
        "environment": "simulated",
        "label": "SIMULATED PAPER ORDER — not a live brokerage order",
        "fill_price": str(fill.price) if fill else None,
        "fill_label": fill.label if fill else None,
        "mark_source": "synthetic",
        "is_live_market_data": False,
    }


def portfolio_view(db: Session, user: User) -> dict:
    paper = ensure_paper_account(db, user)
    cash = cash_balance(db, paper)
    positions = []
    market_value = Decimal("0")
    unrealized = Decimal("0")
    realized = Decimal("0")
    for symbol, pos in _positions(db, paper.id).items():
        realized += pos["realized"]
        qty = pos["quantity"]
        if qty == 0:
            continue
        avg = (pos["cost"] / qty) if qty else Decimal("0")
        bar = latest_bar(db, symbol)
        mark = Decimal(bar.close) if bar else None
        value = (qty * mark).quantize(Decimal("0.01")) if mark is not None else None
        upnl = ((mark - avg) * qty).quantize(Decimal("0.01")) if mark is not None else None
        if value is not None:
            market_value += value
        if upnl is not None:
            unrealized += upnl
        positions.append(
            {
                "symbol": symbol,
                "quantity": str(qty),
                "avg_price": str(avg.quantize(Decimal("0.0001"))),
                "mark": str(mark) if mark is not None else None,
                "market_value": str(value) if value is not None else None,
                "unrealized_pnl": str(upnl) if upnl is not None else None,
                "mark_label": SYNTHETIC_DATA_LABEL if mark is not None else "UNAVAILABLE — no synthetic mark",
            }
        )
    equity = cash + market_value
    return {
        "environment": "simulated",
        "label": "SIMULATED PORTFOLIO — not a brokerage portfolio",
        "is_brokerage_balance": False,
        "cash_usd": str(cash),
        "market_value": str(market_value.quantize(Decimal("0.01"))),
        "equity": str(equity.quantize(Decimal("0.01"))),
        "unrealized_pnl": str(unrealized.quantize(Decimal("0.01"))),
        "realized_pnl": str(realized.quantize(Decimal("0.01"))),
        "positions": positions,
        "live_trading_enabled": False,
    }

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import require_permission
from app.market.indicators import latest_indicator_snapshot
from app.market.labels import SYNTHETIC_DATA_LABEL, UNAVAILABLE_QUOTE_LABEL
from app.market.store import closes_for, get_instrument, list_bars, list_instruments
from app.market.validation import MarketDataValidationError, validate_symbol
from app.models import User
from app.providers.market_data import get_market_data_provider
from app.schemas import IndicatorSnapshotView, InstrumentView, MarketBarView, MarketQuoteView

router = APIRouter(prefix="/market", tags=["market"])


def _symbol_or_400(symbol: str) -> str:
    try:
        return validate_symbol(symbol)
    except MarketDataValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/overview")
def market_overview(
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("providers.read")),
) -> dict:
    del user
    provider = get_market_data_provider()
    instruments = []
    for instrument in list_instruments(db):
        quote = provider.get_quote(instrument.symbol, db)
        instruments.append(
            {
                "symbol": instrument.symbol,
                "name": instrument.name,
                "asset_class": instrument.asset_class,
                "quote": quote.model_dump(),
            }
        )
    return {
        "environment": "simulated",
        "label": SYNTHETIC_DATA_LABEL,
        "is_live_market_data": False,
        "provider": provider.status().model_dump(),
        "instruments": instruments,
    }


@router.get("/instruments", response_model=list[InstrumentView])
def instruments(
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("providers.read")),
) -> list[InstrumentView]:
    del user
    return [
        InstrumentView(
            symbol=row.symbol,
            name=row.name,
            asset_class=row.asset_class,
            status=row.status,
            label=SYNTHETIC_DATA_LABEL,
            is_live_market_data=False,
        )
        for row in list_instruments(db)
    ]


@router.get("/instruments/{symbol}/quote", response_model=MarketQuoteView)
def instrument_quote(
    symbol: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("providers.read")),
) -> MarketQuoteView:
    del user
    cleaned = _symbol_or_400(symbol)
    quote = get_market_data_provider().get_quote(cleaned, db)
    if quote.is_live_market_data:
        raise RuntimeError("Synthetic market data cannot be marked live.")
    return quote


@router.get("/instruments/{symbol}/bars", response_model=list[MarketBarView])
def instrument_bars(
    symbol: str,
    limit: int = Query(default=120, ge=1, le=365),
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("providers.read")),
) -> list[MarketBarView]:
    del user
    cleaned = _symbol_or_400(symbol)
    if get_instrument(db, cleaned) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Instrument not found")
    return [
        MarketBarView(
            session_date=bar.session_date.isoformat(),
            open=str(bar.open),
            high=str(bar.high),
            low=str(bar.low),
            close=str(bar.close),
            volume=bar.volume,
            source=bar.source,
            is_mock=bar.is_mock,
            label=bar.label,
            is_live_market_data=False,
        )
        for bar in list_bars(db, cleaned, limit=limit)
    ]


@router.get("/instruments/{symbol}/indicators", response_model=IndicatorSnapshotView)
def instrument_indicators(
    symbol: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("providers.read")),
) -> IndicatorSnapshotView:
    del user
    cleaned = _symbol_or_400(symbol)
    if get_instrument(db, cleaned) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Instrument not found")
    closes = closes_for(db, cleaned)
    snapshot = latest_indicator_snapshot(closes)
    available = snapshot["available"] == "true"
    return IndicatorSnapshotView(
        symbol=cleaned,
        label=SYNTHETIC_DATA_LABEL if available else UNAVAILABLE_QUOTE_LABEL,
        is_live_market_data=False,
        source="synthetic" if closes else "unavailable",
        sma_20=snapshot["sma_20"],
        sma_50=snapshot["sma_50"],
        ema_12=snapshot["ema_12"],
        ema_26=snapshot["ema_26"],
        rsi_14=snapshot["rsi_14"],
        macd=snapshot["macd"],
        macd_signal=snapshot["macd_signal"],
        macd_histogram=snapshot["macd_histogram"],
        available=available,
    )

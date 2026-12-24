from datetime import date
from decimal import Decimal

from app.market.universe import ALLOWED_ASSET_CLASSES


class MarketDataValidationError(ValueError):
    pass


def _as_decimal(value: Decimal | int | float | str) -> Decimal:
    return Decimal(str(value))


def validate_symbol(symbol: str) -> str:
    cleaned = symbol.strip().upper()
    if not cleaned or not cleaned.replace(".", "").isalnum() or len(cleaned) > 16:
        raise MarketDataValidationError("Symbol is invalid.")
    return cleaned


def validate_asset_class(asset_class: str) -> str:
    if asset_class not in ALLOWED_ASSET_CLASSES:
        raise MarketDataValidationError("Only U.S. stocks and ETFs are in the initial universe.")
    return asset_class


def validate_bar(
    *,
    session_date: date,
    open_: Decimal | int | float | str,
    high: Decimal | int | float | str,
    low: Decimal | int | float | str,
    close: Decimal | int | float | str,
    volume: int,
) -> None:
    if session_date.weekday() >= 5:
        raise MarketDataValidationError("Daily bars must fall on a weekday session date.")
    o, h, l, c = _as_decimal(open_), _as_decimal(high), _as_decimal(low), _as_decimal(close)
    if min(o, h, l, c) <= 0:
        raise MarketDataValidationError("OHLC prices must be positive.")
    if h < max(o, c) or l > min(o, c) or h < l:
        raise MarketDataValidationError("OHLC relationship is invalid.")
    if volume < 0:
        raise MarketDataValidationError("Volume cannot be negative.")


def validate_series(bars: list[dict]) -> None:
    previous: date | None = None
    for bar in bars:
        session = bar["session_date"]
        validate_bar(
            session_date=session,
            open_=bar["open"],
            high=bar["high"],
            low=bar["low"],
            close=bar["close"],
            volume=bar["volume"],
        )
        if previous is not None and session <= previous:
            raise MarketDataValidationError("Bar series must be strictly increasing by session date.")
        previous = session

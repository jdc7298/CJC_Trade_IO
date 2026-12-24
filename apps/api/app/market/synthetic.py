"""Deterministic synthetic daily bars for local development.

These prices are generated from a fixed seed. They are not historical exchange
prints, not licensed vendor data, and must stay labeled synthetic.
"""

from __future__ import annotations

import hashlib
from datetime import date, timedelta
from decimal import Decimal, ROUND_HALF_UP

from app.market.labels import SYNTHETIC_DATA_LABEL
from app.market.universe import SAMPLE_UNIVERSE
from app.market.validation import validate_series

SYNTHETIC_SOURCE = "synthetic"
SYNTHETIC_END = date(2026, 12, 23)
SYNTHETIC_SESSIONS = 180

# Starting sample levels. These are generator seeds, not market quotes.
_START_PRICES = {
    "SPY": Decimal("520.00"),
    "QQQ": Decimal("450.00"),
    "IWM": Decimal("210.00"),
    "DIA": Decimal("390.00"),
    "AAPL": Decimal("190.00"),
    "MSFT": Decimal("410.00"),
    "NVDA": Decimal("120.00"),
    "AMZN": Decimal("180.00"),
    "GOOGL": Decimal("165.00"),
    "JPM": Decimal("200.00"),
}


def _quantize(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.000001"), rounding=ROUND_HALF_UP)


def _unit_interval(symbol: str, session: date, salt: str) -> Decimal:
    digest = hashlib.sha256(f"{symbol}:{session.isoformat()}:{salt}".encode()).hexdigest()
    return Decimal(int(digest[:8], 16)) / Decimal(0xFFFFFFFF)


def session_dates(end: date = SYNTHETIC_END, count: int = SYNTHETIC_SESSIONS) -> list[date]:
    days: list[date] = []
    cursor = end
    while len(days) < count:
        if cursor.weekday() < 5:
            days.append(cursor)
        cursor -= timedelta(days=1)
    days.reverse()
    return days


def generate_symbol_bars(symbol: str, end: date = SYNTHETIC_END, count: int = SYNTHETIC_SESSIONS) -> list[dict]:
    price = _START_PRICES.get(symbol, Decimal("100.00"))
    bars: list[dict] = []
    for session in session_dates(end=end, count=count):
        drift = (_unit_interval(symbol, session, "drift") - Decimal("0.48")) * Decimal("0.02")
        shock = (_unit_interval(symbol, session, "shock") - Decimal("0.5")) * Decimal("0.015")
        open_px = price
        close_px = _quantize(max(Decimal("1.00"), price * (Decimal("1") + drift + shock)))
        wick = _unit_interval(symbol, session, "wick") * Decimal("0.008")
        high_px = _quantize(max(open_px, close_px) * (Decimal("1") + wick))
        low_px = _quantize(min(open_px, close_px) * (Decimal("1") - wick))
        volume = 1_000_000 + int(_unit_interval(symbol, session, "vol") * Decimal("8000000"))
        bars.append(
            {
                "session_date": session,
                "open": _quantize(open_px),
                "high": high_px,
                "low": low_px,
                "close": close_px,
                "volume": volume,
                "source": SYNTHETIC_SOURCE,
                "is_mock": True,
                "label": SYNTHETIC_DATA_LABEL,
            }
        )
        price = close_px
    validate_series(bars)
    return bars


def generate_universe_bars() -> dict[str, list[dict]]:
    return {row["symbol"]: generate_symbol_bars(row["symbol"]) for row in SAMPLE_UNIVERSE}

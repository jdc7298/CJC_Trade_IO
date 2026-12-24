from decimal import Decimal

from app.market.indicators import latest_indicator_snapshot, rsi, sma
from app.market.labels import SYNTHETIC_DATA_LABEL


def technical_summary(symbol: str, closes: list[Decimal]) -> dict:
    snapshot = latest_indicator_snapshot(closes)
    last = str(closes[-1]) if closes else None
    trend = "unavailable"
    rsi_state = "unavailable"
    if snapshot["sma_20"] and snapshot["sma_50"] and last:
        sma20 = Decimal(snapshot["sma_20"])
        sma50 = Decimal(snapshot["sma_50"])
        if sma20 > sma50:
            trend = "sma20_above_sma50"
        elif sma20 < sma50:
            trend = "sma20_below_sma50"
        else:
            trend = "sma20_equal_sma50"
    rsi_series = rsi(closes, 14)
    last_rsi = next((value for value in reversed(rsi_series) if value is not None), None)
    if last_rsi is not None:
        if last_rsi >= Decimal("70"):
            rsi_state = "elevated"
        elif last_rsi <= Decimal("30"):
            rsi_state = "depressed"
        else:
            rsi_state = "mid_range"
    sma20_series = sma(closes, 20)
    return {
        "symbol": symbol,
        "label": SYNTHETIC_DATA_LABEL,
        "is_live_market_data": False,
        "source": "deterministic",
        "last_close": last,
        "trend": trend,
        "rsi_state": rsi_state,
        "indicators": snapshot,
        "bars_used": len(closes),
        "sma_20_available": sma20_series[-1] is not None if sma20_series else False,
        "disclaimer": "Technical labels are calculated from synthetic sample bars. They are not advice and not live market analysis.",
    }

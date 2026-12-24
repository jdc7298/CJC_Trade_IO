"""Deterministic technical indicators. Missing history returns unavailable, never a guess."""

from decimal import Decimal, ROUND_HALF_UP


def _q(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.000001"), rounding=ROUND_HALF_UP)


def sma(values: list[Decimal], period: int) -> list[Decimal | None]:
    if period <= 0:
        raise ValueError("period must be positive")
    out: list[Decimal | None] = []
    for index in range(len(values)):
        if index + 1 < period:
            out.append(None)
            continue
        window = values[index + 1 - period : index + 1]
        out.append(_q(sum(window, Decimal("0")) / Decimal(period)))
    return out


def ema(values: list[Decimal], period: int) -> list[Decimal | None]:
    if period <= 0:
        raise ValueError("period must be positive")
    if not values:
        return []
    multiplier = Decimal("2") / Decimal(period + 1)
    out: list[Decimal | None] = [None] * len(values)
    if len(values) < period:
        return out
    seed = sum(values[:period], Decimal("0")) / Decimal(period)
    out[period - 1] = _q(seed)
    prev = seed
    for index in range(period, len(values)):
        prev = (values[index] - prev) * multiplier + prev
        out[index] = _q(prev)
    return out


def rsi(values: list[Decimal], period: int = 14) -> list[Decimal | None]:
    if period <= 0:
        raise ValueError("period must be positive")
    out: list[Decimal | None] = [None] * len(values)
    if len(values) <= period:
        return out
    gains = Decimal("0")
    losses = Decimal("0")
    for index in range(1, period + 1):
        change = values[index] - values[index - 1]
        if change >= 0:
            gains += change
        else:
            losses -= change
    avg_gain = gains / Decimal(period)
    avg_loss = losses / Decimal(period)
    out[period] = _rsi_from_avgs(avg_gain, avg_loss)
    for index in range(period + 1, len(values)):
        change = values[index] - values[index - 1]
        gain = change if change > 0 else Decimal("0")
        loss = -change if change < 0 else Decimal("0")
        avg_gain = (avg_gain * Decimal(period - 1) + gain) / Decimal(period)
        avg_loss = (avg_loss * Decimal(period - 1) + loss) / Decimal(period)
        out[index] = _rsi_from_avgs(avg_gain, avg_loss)
    return out


def _rsi_from_avgs(avg_gain: Decimal, avg_loss: Decimal) -> Decimal:
    if avg_loss == 0:
        return Decimal("100")
    rs = avg_gain / avg_loss
    return _q(Decimal("100") - (Decimal("100") / (Decimal("1") + rs)))


def macd(
    values: list[Decimal], fast: int = 12, slow: int = 26, signal: int = 9
) -> dict[str, list[Decimal | None]]:
    fast_ema = ema(values, fast)
    slow_ema = ema(values, slow)
    line: list[Decimal | None] = []
    for left, right in zip(fast_ema, slow_ema, strict=True):
        if left is None or right is None:
            line.append(None)
        else:
            line.append(_q(left - right))
    usable = [value if value is not None else Decimal("0") for value in line]
    # Signal EMA is defined only after the MACD line itself exists.
    first_ready = next((i for i, value in enumerate(line) if value is not None), None)
    signal_line: list[Decimal | None] = [None] * len(values)
    hist: list[Decimal | None] = [None] * len(values)
    if first_ready is not None:
        tail = ema(usable[first_ready:], signal)
        for offset, value in enumerate(tail):
            idx = first_ready + offset
            if line[idx] is None or value is None:
                continue
            signal_line[idx] = value
            hist[idx] = _q(line[idx] - value)
    return {"macd": line, "signal": signal_line, "histogram": hist}


def latest_indicator_snapshot(closes: list[Decimal]) -> dict[str, str | None]:
    def last(series: list[Decimal | None]) -> str | None:
        for value in reversed(series):
            if value is not None:
                return str(value)
        return None

    macd_values = macd(closes)
    return {
        "sma_20": last(sma(closes, 20)),
        "sma_50": last(sma(closes, 50)),
        "ema_12": last(ema(closes, 12)),
        "ema_26": last(ema(closes, 26)),
        "rsi_14": last(rsi(closes, 14)),
        "macd": last(macd_values["macd"]),
        "macd_signal": last(macd_values["signal"]),
        "macd_histogram": last(macd_values["histogram"]),
        "available": "true" if len(closes) >= 50 else "false",
    }

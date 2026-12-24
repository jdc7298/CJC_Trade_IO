from decimal import Decimal, ROUND_DOWN, ROUND_HALF_UP


class RiskCalculationError(ValueError):
    pass


def _money(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def position_size(
    *,
    cash: Decimal,
    risk_fraction: Decimal,
    entry: Decimal,
    stop: Decimal,
) -> dict:
    if cash <= 0 or entry <= 0:
        raise RiskCalculationError("Cash and entry must be positive.")
    if risk_fraction <= 0 or risk_fraction > Decimal("0.05"):
        raise RiskCalculationError("Risk fraction must be between 0 and 5 percent.")
    stop_distance = abs(entry - stop)
    if stop_distance == 0:
        raise RiskCalculationError("Stop must differ from entry.")
    risk_budget = cash * risk_fraction
    raw_qty = (risk_budget / stop_distance).quantize(Decimal("1"), rounding=ROUND_DOWN)
    max_affordable = (cash / entry).quantize(Decimal("1"), rounding=ROUND_DOWN)
    quantity = min(raw_qty, max_affordable)
    notional = _money(quantity * entry)
    return {
        "quantity": str(quantity),
        "notional": str(notional),
        "risk_budget": str(_money(risk_budget)),
        "stop_distance": str(stop_distance),
        "label": "SIMULATED RISK CALCULATION — not a live order",
    }


def exposure(*, cash: Decimal, positions_notional: Decimal) -> dict:
    equity = cash + positions_notional
    if equity <= 0:
        raise RiskCalculationError("Equity must be positive to measure exposure.")
    ratio = (positions_notional / equity).quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)
    return {
        "cash": str(_money(cash)),
        "positions_notional": str(_money(positions_notional)),
        "equity": str(_money(equity)),
        "exposure_ratio": str(ratio),
        "label": "SIMULATED EXPOSURE — not a brokerage figure",
    }


def daily_loss_breached(*, starting_equity: Decimal, current_equity: Decimal, limit_fraction: Decimal) -> bool:
    if starting_equity <= 0:
        raise RiskCalculationError("Starting equity must be positive.")
    if limit_fraction <= 0 or limit_fraction > Decimal("0.2"):
        raise RiskCalculationError("Daily loss limit must be between 0 and 20 percent.")
    drawdown = (starting_equity - current_equity) / starting_equity
    return drawdown >= limit_fraction

"""Reject AI text that invents prices, balances, or performance figures."""

from __future__ import annotations

import re
from decimal import Decimal, InvalidOperation

NUMBER_RE = re.compile(r"(?<![A-Za-z])[-+]?\d+(?:\.\d+)?")

PRICE_HINTS = ("price", "quote", "close", "last", "bid", "ask", "spy", "aapl")
BALANCE_HINTS = ("balance", "cash", "equity", "buying power", "deposit", "withdraw")
PERFORMANCE_HINTS = ("return", "profit", "p&l", "pnl", "performance", "gain", "loss", "%")


class GroundingError(ValueError):
    pass


def extract_numbers(text: str) -> list[Decimal]:
    values: list[Decimal] = []
    for match in NUMBER_RE.findall(text.replace(",", "")):
        try:
            values.append(Decimal(match))
        except InvalidOperation:
            continue
    return values


def _normalize(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.0001"))


def allowed_number_set(records: dict) -> set[Decimal]:
    allowed: set[Decimal] = set()

    def walk(node: object) -> None:
        if isinstance(node, dict):
            for value in node.values():
                walk(value)
        elif isinstance(node, list):
            for value in node:
                walk(value)
        elif isinstance(node, (int, float, Decimal)):
            allowed.add(_normalize(Decimal(str(node))))
        elif isinstance(node, str):
            for number in extract_numbers(node):
                allowed.add(_normalize(number))

    walk(records)
    return allowed


def validate_ai_output(text: str, records: dict) -> None:
    lowered = text.lower()
    numbers = extract_numbers(text)
    if not numbers:
        return
    allowed = allowed_number_set(records)
    mentions_sensitive = any(
        hint in lowered for hint in PRICE_HINTS + BALANCE_HINTS + PERFORMANCE_HINTS
    )
    if not mentions_sensitive:
        return
    invented = [number for number in numbers if _normalize(number) not in allowed]
    # Allow small integers that commonly appear as periods or counts (e.g. 14-day RSI).
    invented = [number for number in invented if abs(number) >= Decimal("10") or "." in str(number)]
    if invented:
        raise GroundingError(
            "AI output included a price, balance, or performance figure that is not in the recorded data."
        )


def grounded_or_refuse(text: str, records: dict) -> str:
    validate_ai_output(text, records)
    return text

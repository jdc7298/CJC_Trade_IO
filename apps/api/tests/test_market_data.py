from datetime import date
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient

from app.market.indicators import ema, latest_indicator_snapshot, rsi, sma
from app.market.synthetic import generate_symbol_bars
from app.market.validation import MarketDataValidationError, validate_bar, validate_series
from app.providers.market_data import StubMarketDataProvider, SyntheticMarketDataProvider
from tests.conftest import auth_header


def test_synthetic_series_is_deterministic_and_valid():
    first = generate_symbol_bars("SPY")
    second = generate_symbol_bars("SPY")
    assert first == second
    assert len(first) == 180
    validate_series(first)
    assert all(bar["is_mock"] is True for bar in first)
    assert all("synthetic" in bar["label"].lower() for bar in first)


def test_validation_rejects_inverted_ohlc():
    with pytest.raises(MarketDataValidationError):
        validate_bar(
            session_date=date(2026, 12, 23),
            open_=Decimal("10"),
            high=Decimal("9"),
            low=Decimal("8"),
            close=Decimal("9.5"),
            volume=100,
        )


def test_validation_rejects_weekend_session():
    with pytest.raises(MarketDataValidationError):
        validate_bar(
            session_date=date(2026, 12, 26),
            open_=Decimal("10"),
            high=Decimal("11"),
            low=Decimal("9"),
            close=Decimal("10.5"),
            volume=100,
        )


def test_sma_and_rsi_need_history():
    values = [Decimal(str(i)) for i in range(1, 11)]
    assert sma(values, 20)[-1] is None
    snapshot = latest_indicator_snapshot(values)
    assert snapshot["available"] == "false"
    assert snapshot["sma_50"] is None


def test_sma_matches_known_window():
    values = [Decimal("1"), Decimal("2"), Decimal("3"), Decimal("4")]
    assert sma(values, 3)[-1] == Decimal("3.000000")


def test_ema_and_rsi_produce_values_with_enough_history():
    closes = [bar["close"] for bar in generate_symbol_bars("AAPL")]
    assert ema(closes, 12)[-1] is not None
    assert rsi(closes, 14)[-1] is not None
    snapshot = latest_indicator_snapshot(closes)
    assert snapshot["available"] == "true"
    assert snapshot["sma_20"] is not None
    assert snapshot["macd"] is not None


def test_stub_provider_still_does_not_invent_prices():
    quote = StubMarketDataProvider().get_quote("SPY")
    assert quote.last is None
    assert quote.source == "unavailable"
    assert quote.is_live_market_data is False


def test_synthetic_provider_never_marks_live(db_session):
    quote = SyntheticMarketDataProvider().get_quote("SPY", db_session)
    assert quote.is_live_market_data is False
    assert quote.source == "synthetic"
    assert quote.last is not None


def test_unknown_symbol_is_unavailable(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    response = client.get("/market/instruments/ZZZZ/quote", headers=headers)
    assert response.status_code == 200
    body = response.json()
    assert body["source"] == "unavailable"
    assert body["last"] is None
    assert body["is_live_market_data"] is False


def test_market_overview_and_bars_are_labeled(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    overview = client.get("/market/overview", headers=headers)
    assert overview.status_code == 200
    body = overview.json()
    assert body["is_live_market_data"] is False
    assert "synthetic" in body["label"].lower()
    symbols = {row["symbol"] for row in body["instruments"]}
    assert {"SPY", "AAPL", "QQQ"} <= symbols

    bars = client.get("/market/instruments/SPY/bars?limit=5", headers=headers)
    assert bars.status_code == 200
    rows = bars.json()
    assert len(rows) == 5
    assert all(row["is_mock"] is True for row in rows)
    assert all(row["is_live_market_data"] is False for row in rows)

    indicators = client.get("/market/instruments/SPY/indicators", headers=headers)
    assert indicators.status_code == 200
    snap = indicators.json()
    assert snap["available"] is True
    assert snap["is_live_market_data"] is False
    assert snap["sma_20"] is not None


def test_customer_cannot_see_unauthenticated_market(client: TestClient):
    response = client.get("/market/overview")
    assert response.status_code == 401

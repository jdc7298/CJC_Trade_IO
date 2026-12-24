from decimal import Decimal

import pytest
from fastapi.testclient import TestClient

from app.config import get_settings
from app.intelligence.grounding import GroundingError, validate_ai_output
from app.intelligence.risk import daily_loss_breached, exposure, position_size
from app.intelligence.technical import technical_summary
from app.market.store import closes_for
from app.providers.ai import LocalMockAIProvider, StubAIProvider, get_ai_provider
from tests.conftest import auth_header


def test_default_ai_provider_is_unavailable_stub():
    get_settings.cache_clear()
    provider = get_ai_provider()
    assert isinstance(provider, StubAIProvider)
    result = provider.complete("hello")
    assert result.available is False
    assert result.source == "unavailable"


def test_local_mock_restates_recorded_figures_only():
    mock = LocalMockAIProvider()
    result = mock.complete("summarize", {"symbol": "SPY", "last_close": "512.34", "simulated_cash": "100000.00"})
    assert result.available is True
    assert "512.34" in result.text
    assert "100000.00" in result.text
    validate_ai_output(result.text, {"last_close": "512.34", "simulated_cash": "100000.00"})


def test_grounding_rejects_invented_price():
    with pytest.raises(GroundingError):
        validate_ai_output(
            "SPY last price is 999.99 and the cash balance is 100000.00",
            {"last_close": "512.34", "simulated_cash": "100000.00"},
        )


def test_grounding_rejects_invented_performance():
    with pytest.raises(GroundingError):
        validate_ai_output(
            "Paper performance return is 42.5 percent",
            {"paper_return": "1.2"},
        )


def test_position_size_and_exposure_are_deterministic():
    sized = position_size(
        cash=Decimal("100000"),
        risk_fraction=Decimal("0.01"),
        entry=Decimal("100"),
        stop=Decimal("95"),
    )
    assert sized["quantity"] == "200"
    view = exposure(cash=Decimal("80000"), positions_notional=Decimal("20000"))
    assert view["exposure_ratio"] == "0.2000"
    assert daily_loss_breached(
        starting_equity=Decimal("100000"),
        current_equity=Decimal("97000"),
        limit_fraction=Decimal("0.02"),
    )


def test_technical_summary_uses_synthetic_closes(db_session):
    closes = closes_for(db_session, "SPY")
    summary = technical_summary("SPY", closes)
    assert summary["is_live_market_data"] is False
    assert summary["source"] == "deterministic"
    assert summary["last_close"] is not None
    assert summary["indicators"]["sma_20"] is not None


def test_analysis_and_ask_endpoints(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    analysis = client.get("/intelligence/analysis/SPY", headers=headers)
    assert analysis.status_code == 200
    body = analysis.json()
    assert body["is_live_market_data"] is False
    assert "synthetic" in body["label"].lower()

    ask = client.post("/intelligence/ask", headers=headers, json={"prompt": "Summarize SPY", "symbol": "SPY"})
    assert ask.status_code == 200
    payload = ask.json()
    assert payload["available"] is False
    assert payload["source"] == "unavailable"


def test_risk_endpoint(client: TestClient):
    headers = auth_header(client, "user@cjc.local", "UserDev123!")
    response = client.post(
        "/intelligence/risk/position-size",
        headers=headers,
        json={"cash": "100000", "risk_fraction": "0.01", "entry": "100", "stop": "95"},
    )
    assert response.status_code == 200
    assert response.json()["quantity"] == "200"
    assert "simulated" in response.json()["label"].lower()

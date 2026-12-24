from abc import ABC, abstractmethod

from app.schemas import MarketQuoteView, ProviderStatus


class MarketDataProvider(ABC):
    """Provider-independent market data interface."""

    @abstractmethod
    def status(self) -> ProviderStatus:
        raise NotImplementedError

    @abstractmethod
    def get_quote(self, symbol: str) -> MarketQuoteView:
        raise NotImplementedError


class StubMarketDataProvider(MarketDataProvider):
    """Returns unavailable quotes. Does not fabricate live market prices."""

    def status(self) -> ProviderStatus:
        return ProviderStatus(
            name="market_data",
            mode="stub",
            connected=False,
            live=False,
            label="UNAVAILABLE — no licensed market data provider is configured",
            detail="Quotes are not live. The stub does not invent prices.",
        )

    def get_quote(self, symbol: str) -> MarketQuoteView:
        return MarketQuoteView(
            source="unavailable",
            label="UNAVAILABLE — not live market data",
            is_live_market_data=False,
            symbol=symbol.upper(),
            last=None,
        )


def get_market_data_provider() -> MarketDataProvider:
    return StubMarketDataProvider()

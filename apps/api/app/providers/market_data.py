from abc import ABC, abstractmethod
from decimal import Decimal

from sqlalchemy.orm import Session

from app.market.labels import SYNTHETIC_DATA_DETAIL, SYNTHETIC_DATA_LABEL, UNAVAILABLE_QUOTE_LABEL
from app.market.store import latest_bar
from app.market.validation import MarketDataValidationError, validate_symbol
from app.schemas import MarketQuoteView, ProviderStatus


class MarketDataProvider(ABC):
    """Provider-independent market data interface."""

    @abstractmethod
    def status(self) -> ProviderStatus:
        raise NotImplementedError

    @abstractmethod
    def get_quote(self, symbol: str, db: Session | None = None) -> MarketQuoteView:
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

    def get_quote(self, symbol: str, db: Session | None = None) -> MarketQuoteView:
        del db
        return MarketQuoteView(
            source="unavailable",
            label=UNAVAILABLE_QUOTE_LABEL,
            is_live_market_data=False,
            symbol=symbol.upper(),
            last=None,
        )


class SyntheticMarketDataProvider(MarketDataProvider):
    """Serves labeled synthetic sample bars stored locally. Never marks data live."""

    def status(self) -> ProviderStatus:
        return ProviderStatus(
            name="market_data",
            mode="synthetic",
            connected=True,
            live=False,
            label=SYNTHETIC_DATA_LABEL,
            detail=SYNTHETIC_DATA_DETAIL,
        )

    def get_quote(self, symbol: str, db: Session | None = None) -> MarketQuoteView:
        try:
            cleaned = validate_symbol(symbol)
        except MarketDataValidationError:
            cleaned = symbol.upper()
        if db is None:
            return MarketQuoteView(
                source="unavailable",
                label=UNAVAILABLE_QUOTE_LABEL,
                is_live_market_data=False,
                symbol=cleaned,
                last=None,
            )
        bar = latest_bar(db, cleaned)
        if bar is None:
            return MarketQuoteView(
                source="unavailable",
                label=UNAVAILABLE_QUOTE_LABEL,
                is_live_market_data=False,
                symbol=cleaned,
                last=None,
            )
        last = Decimal(bar.close)
        return MarketQuoteView(
            source="synthetic",
            label=SYNTHETIC_DATA_LABEL,
            is_live_market_data=False,
            symbol=cleaned,
            last=str(last),
            as_of=bar.session_date.isoformat(),
            is_mock=True,
        )


def get_market_data_provider() -> MarketDataProvider:
    return SyntheticMarketDataProvider()

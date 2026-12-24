from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import require_permission
from app.models import User
from app.providers.ai import get_ai_provider
from app.providers.brokerage import get_brokerage_provider
from app.providers.market_data import get_market_data_provider
from app.schemas import AICompletionView, MarketQuoteView, ProviderStatus

router = APIRouter(prefix="/providers", tags=["providers"])


class AIPrompt(BaseModel):
    prompt: str = Field(min_length=1, max_length=4000)


@router.get("/status", response_model=list[ProviderStatus])
def provider_status(user: User = Depends(require_permission("providers.read"))) -> list[ProviderStatus]:
    del user
    return [
        get_brokerage_provider().status(),
        get_market_data_provider().status(),
        get_ai_provider().status(),
    ]


@router.get("/market-data/quote", response_model=MarketQuoteView)
def market_quote(
    symbol: str = "SPY",
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("providers.read")),
) -> MarketQuoteView:
    del user
    quote = get_market_data_provider().get_quote(symbol, db)
    if quote.is_live_market_data:
        raise RuntimeError("Market data cannot be marked live in this build.")
    return quote


@router.post("/ai/complete", response_model=AICompletionView)
def ai_complete(
    payload: AIPrompt,
    user: User = Depends(require_permission("providers.read")),
) -> AICompletionView:
    del user
    result = get_ai_provider().complete(payload.prompt)
    if result.available and result.source != "local_mock":
        raise RuntimeError("Only the local mock AI provider may report as available.")
    return result

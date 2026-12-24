from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import require_permission
from app.intelligence.grounding import GroundingError, grounded_or_refuse
from app.intelligence.risk import RiskCalculationError, daily_loss_breached, exposure, position_size
from app.intelligence.technical import technical_summary
from app.market.store import closes_for, get_instrument
from app.market.validation import MarketDataValidationError, validate_symbol
from app.models import ResearchArtifact, User
from app.providers.ai import get_ai_provider
from app.schemas import AICompletionView

router = APIRouter(prefix="/intelligence", tags=["intelligence"])


class AskRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=4000)
    symbol: str = "SPY"


class RiskSizeRequest(BaseModel):
    cash: str
    risk_fraction: str
    entry: str
    stop: str


class ExposureRequest(BaseModel):
    cash: str
    positions_notional: str


class DailyLossRequest(BaseModel):
    starting_equity: str
    current_equity: str
    limit_fraction: str


def _symbol_or_400(symbol: str) -> str:
    try:
        return validate_symbol(symbol)
    except MarketDataValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/analysis/{symbol}")
def analysis(
    symbol: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("providers.read")),
) -> dict:
    del user
    cleaned = _symbol_or_400(symbol)
    if get_instrument(db, cleaned) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Instrument not found")
    closes = closes_for(db, cleaned)
    summary = technical_summary(cleaned, closes)
    db.add(
        ResearchArtifact(
            author_type="deterministic",
            model_provider="none",
            symbol=cleaned,
            content=str(summary),
            grounded=True,
        )
    )
    db.commit()
    return summary


@router.post("/ask", response_model=AICompletionView)
def ask(
    payload: AskRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_permission("providers.read")),
) -> AICompletionView:
    cleaned = _symbol_or_400(payload.symbol)
    closes = closes_for(db, cleaned)
    summary = technical_summary(cleaned, closes) if closes else {}
    cash = str(user.simulated_account.cash_usd) if user.simulated_account else None
    records = {
        "symbol": cleaned,
        "last_close": summary.get("last_close"),
        "simulated_cash": cash,
        "indicators": summary.get("indicators", {}),
        "bars_used": summary.get("bars_used"),
    }
    provider = get_ai_provider()
    result = provider.complete(payload.prompt, records)
    if not result.available:
        return result
    try:
        grounded_or_refuse(result.text, records)
    except GroundingError as exc:
        db.add(
            ResearchArtifact(
                author_type="model",
                model_provider=result.source,
                symbol=cleaned,
                content=result.text,
                grounded=False,
            )
        )
        db.commit()
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    db.add(
        ResearchArtifact(
            author_type="model",
            model_provider=result.source,
            symbol=cleaned,
            content=result.text,
            grounded=True,
        )
    )
    db.commit()
    result.grounded = True
    return result


@router.post("/risk/position-size")
def risk_position_size(
    payload: RiskSizeRequest,
    user: User = Depends(require_permission("providers.read")),
) -> dict:
    del user
    try:
        from decimal import Decimal

        return position_size(
            cash=Decimal(payload.cash),
            risk_fraction=Decimal(payload.risk_fraction),
            entry=Decimal(payload.entry),
            stop=Decimal(payload.stop),
        )
    except (RiskCalculationError, Exception) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/risk/exposure")
def risk_exposure(
    payload: ExposureRequest,
    user: User = Depends(require_permission("providers.read")),
) -> dict:
    del user
    try:
        from decimal import Decimal

        return exposure(cash=Decimal(payload.cash), positions_notional=Decimal(payload.positions_notional))
    except (RiskCalculationError, Exception) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/risk/daily-loss")
def risk_daily_loss(
    payload: DailyLossRequest,
    user: User = Depends(require_permission("providers.read")),
) -> dict:
    del user
    try:
        from decimal import Decimal

        breached = daily_loss_breached(
            starting_equity=Decimal(payload.starting_equity),
            current_equity=Decimal(payload.current_equity),
            limit_fraction=Decimal(payload.limit_fraction),
        )
        return {
            "breached": breached,
            "label": "SIMULATED RISK CHECK — not a live trading control execution",
        }
    except (RiskCalculationError, Exception) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

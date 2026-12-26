from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.market.labels import SYNTHETIC_DATA_LABEL
from app.market.synthetic import SYNTHETIC_SOURCE, generate_universe_bars
from app.market.universe import SAMPLE_UNIVERSE
from app.market.validation import validate_asset_class, validate_series, validate_symbol
from app.models import Instrument, MarketBar


def ensure_sample_universe(db: Session) -> None:
    existing = {row.symbol: row for row in db.scalars(select(Instrument)).all()}
    for item in SAMPLE_UNIVERSE:
        symbol = validate_symbol(item["symbol"])
        validate_asset_class(item["asset_class"])
        if symbol not in existing:
            db.add(
                Instrument(
                    symbol=symbol,
                    name=item["name"],
                    asset_class=item["asset_class"],
                    status="active",
                )
            )
    db.flush()


def ingest_synthetic_bars(db: Session) -> int:
    ensure_sample_universe(db)
    instruments = {row.symbol: row for row in db.scalars(select(Instrument)).all()}
    written = 0
    generated = generate_universe_bars()
    for symbol, bars in generated.items():
        validate_series(bars)
        instrument = instruments[symbol]
        existing_dates = {
            row.session_date
            for row in db.scalars(
                select(MarketBar).where(
                    MarketBar.instrument_id == instrument.id,
                    MarketBar.timeframe == "1d",
                )
            ).all()
        }
        for bar in bars:
            if bar["session_date"] in existing_dates:
                continue
            db.add(
                MarketBar(
                    instrument_id=instrument.id,
                    timeframe="1d",
                    session_date=bar["session_date"],
                    open=bar["open"],
                    high=bar["high"],
                    low=bar["low"],
                    close=bar["close"],
                    volume=bar["volume"],
                    source=SYNTHETIC_SOURCE,
                    is_mock=True,
                    label=SYNTHETIC_DATA_LABEL,
                )
            )
            written += 1
    db.flush()
    return written


def list_instruments(db: Session) -> list[Instrument]:
    return list(db.scalars(select(Instrument).order_by(Instrument.symbol.asc())).all())


def get_instrument(db: Session, symbol: str) -> Instrument | None:
    return db.scalar(select(Instrument).where(Instrument.symbol == validate_symbol(symbol)))


def list_bars(db: Session, symbol: str, limit: int = 180) -> list[MarketBar]:
    instrument = get_instrument(db, symbol)
    if instrument is None:
        return []
    rows = db.scalars(
        select(MarketBar)
        .where(MarketBar.instrument_id == instrument.id, MarketBar.timeframe == "1d")
        .order_by(MarketBar.session_date.desc())
        .limit(limit)
    ).all()
    return list(reversed(rows))


def latest_bar(db: Session, symbol: str) -> MarketBar | None:
    bars = list_bars(db, symbol, limit=1)
    return bars[-1] if bars else None


def bar_on_date(db: Session, symbol: str, session_date) -> MarketBar | None:
    instrument = get_instrument(db, symbol)
    if instrument is None:
        return None
    return db.scalar(
        select(MarketBar).where(
            MarketBar.instrument_id == instrument.id,
            MarketBar.timeframe == "1d",
            MarketBar.session_date == session_date,
        )
    )


def closes_for(db: Session, symbol: str) -> list[Decimal]:
    return [bar.close for bar in list_bars(db, symbol)]

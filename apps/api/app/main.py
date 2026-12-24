from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.db import SessionLocal, init_db
from app.market.store import ingest_synthetic_bars
from app.finance.strategies import seed_sample_strategy
from app.routers import accounts, admin, auth, health, intelligence, market, paper, providers, staff
from app.seed import seed_development_users


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    init_db()
    if settings.seed_on_startup and settings.app_env == "development":
        db = SessionLocal()
        try:
            seed_development_users(db)
            ingest_synthetic_bars(db)
            seed_sample_strategy(db)
            db.commit()
        finally:
            db.close()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="CJC Trade IO API",
        version="0.1.0",
        description="Local simulated platform. Live brokerage and live trading are disabled.",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(health.router)
    app.include_router(auth.router)
    app.include_router(accounts.router)
    app.include_router(providers.router)
    app.include_router(market.router)
    app.include_router(intelligence.router)
    app.include_router(paper.router)
    app.include_router(staff.router)
    app.include_router(admin.router)
    return app


app = create_app()

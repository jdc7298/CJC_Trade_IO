from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_JWT_SECRET = "dev-only-change-me-not-for-production"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    database_url: str = (
        "postgresql+psycopg://cjc:cjc_local_dev@127.0.0.1:5432/cjc_trade"
    )
    test_database_url: str = (
        "postgresql+psycopg://cjc:cjc_local_dev@127.0.0.1:5432/cjc_trade_test"
    )
    jwt_secret: str = DEV_JWT_SECRET
    jwt_expire_minutes: int = 480
    cors_origins: str = "http://localhost:3000"
    cookie_secure: bool = False
    seed_on_startup: bool = True
    live_trading_enabled: bool = False
    ai_provider: str = "stub"
    seed_admin_email: str = "admin@cjc.local"
    seed_admin_password: str = "AdminDev123!"
    seed_user_email: str = "user@cjc.local"
    seed_user_password: str = "UserDev123!"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    def validate_runtime(self) -> None:
        if self.live_trading_enabled:
            raise RuntimeError(
                "LIVE_TRADING_ENABLED is not allowed in the simulated build."
            )
        if self.ai_provider not in {"stub", "local_mock"}:
            raise RuntimeError(
                "AI_PROVIDER must be stub or local_mock. Paid AI providers are not enabled."
            )
        if self.app_env == "production" and self.jwt_secret == DEV_JWT_SECRET:
            raise RuntimeError("JWT_SECRET must be set to a non-default value.")


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.validate_runtime()
    return settings

from abc import ABC, abstractmethod

from app.config import get_settings
from app.schemas import AICompletionView, ProviderStatus


class AIProvider(ABC):
    """Provider-independent AI interface. Paid vendors are not wired."""

    @abstractmethod
    def status(self) -> ProviderStatus:
        raise NotImplementedError

    @abstractmethod
    def complete(self, prompt: str, context: dict | None = None) -> AICompletionView:
        raise NotImplementedError


class StubAIProvider(AIProvider):
    def status(self) -> ProviderStatus:
        return ProviderStatus(
            name="ai",
            mode="stub",
            connected=False,
            live=False,
            label="UNAVAILABLE — no AI provider is configured",
            detail="The stub does not call a paid model API and does not invent research.",
        )

    def complete(self, prompt: str, context: dict | None = None) -> AICompletionView:
        del prompt, context
        return AICompletionView(
            source="unavailable",
            label="UNAVAILABLE — no AI provider is configured",
            available=False,
            text="AI completions are unavailable unless a local mock is enabled.",
        )


class LocalMockAIProvider(AIProvider):
    """Deterministic local mock. Restates recorded context only. No network call."""

    def status(self) -> ProviderStatus:
        return ProviderStatus(
            name="ai",
            mode="local_mock",
            connected=True,
            live=False,
            label="LOCAL MOCK — not a paid AI provider",
            detail="The mock restates recorded figures only and cannot invent prices, balances, or performance.",
        )

    def complete(self, prompt: str, context: dict | None = None) -> AICompletionView:
        records = context or {}
        symbol = records.get("symbol", "the requested symbol")
        last = records.get("last_close")
        balance = records.get("simulated_cash")
        parts = [
            "LOCAL MOCK research note.",
            f"Prompt received for {symbol}.",
        ]
        if last is not None:
            parts.append(f"Recorded synthetic last close is {last}.")
        else:
            parts.append("No recorded last close is available.")
        if balance is not None:
            parts.append(f"Recorded simulated cash is {balance}.")
        parts.append("This mock does not invent prices, balances, or performance.")
        del prompt
        return AICompletionView(
            source="local_mock",
            label="LOCAL MOCK — not a paid AI provider",
            available=True,
            text=" ".join(parts),
        )


def get_ai_provider() -> AIProvider:
    settings = get_settings()
    if settings.ai_provider == "local_mock":
        return LocalMockAIProvider()
    return StubAIProvider()

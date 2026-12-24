from abc import ABC, abstractmethod

from app.schemas import AICompletionView, ProviderStatus


class AIProvider(ABC):
    """Provider-independent AI interface. No model vendor is wired in Phase 1."""

    @abstractmethod
    def status(self) -> ProviderStatus:
        raise NotImplementedError

    @abstractmethod
    def complete(self, prompt: str) -> AICompletionView:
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

    def complete(self, prompt: str) -> AICompletionView:
        del prompt
        return AICompletionView(
            source="unavailable",
            label="UNAVAILABLE — no AI provider is configured",
            available=False,
            text="AI completions are unavailable in the local foundation.",
        )


def get_ai_provider() -> AIProvider:
    return StubAIProvider()

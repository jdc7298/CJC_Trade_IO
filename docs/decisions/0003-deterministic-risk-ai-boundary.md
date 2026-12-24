# ADR 0003: Deterministic risk and authorization above AI

- Status: Decided
- Date: 2026-12-24

## Context

The intelligence system uses LLMs for research, interpretation, summarization, education, and structured reasoning. Prices, indicators, sizing, Greeks, exposure, order validation, and risk must be deterministic. AI output and external content are untrusted.

## Decision

LLMs may draft research and proposals. Deterministic engines own calculations and risk checks. No AI model may override deterministic risk controls or customer authorization. No employee or AI agent gets unrestricted access to customer funds, withdrawals, or live execution.

## Consequences

- Order and transfer paths do not accept a model verdict as authorization.
- Missing market data stays unavailable.
- Prompt-injection controls are required on retrieval and tools.

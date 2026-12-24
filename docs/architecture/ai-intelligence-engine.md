# AI intelligence engine architecture

## Purpose

Provide proprietary market intelligence for research, interpretation, summarization, education, and structured reasoning, without letting a model become the system of record for prices, balances, risk, or orders.

## Decision boundary

**Decided:** specialized agents plus deterministic engines. LLMs do not calculate official prices, indicators used for risk, sizing, Greeks, exposure, order validation, or risk limits. AI must never fabricate market data, results, balances, or performance. No AI model may override deterministic risk controls or customer authorization.

**Proposed:** provider-independent model architecture. Candidates to evaluate, not integrate all at once: Grok/xAI, OpenAI, Claude, Gemini, FinGPT, FinRL, XGBoost, LightGBM, PyTorch.

Which model is used first is unresolved and needs evaluation of licensing, cost, security, and data handling. No model vendor is purchased by this documentation.

## Components

```text
Untrusted inputs
  news, social, documents, user prompts, model drafts
        |
        v
Ingestion and labeling ---- source, time, license, trust class
        |
        +--> Deterministic engines
        |      prices, indicators, sizing, exposure, validation
        |
        +--> Research agents
        |      retrieve, summarize, compare, draft structured notes
        |
        v
Policy and grounding check
  reject fabricated figures; attach citations to recorded data
        |
        v
Customer assistant / staff research / strategy proposal draft
        |
        v
Customer authorization + deterministic risk   [orders remain gated for live]
```

## Deterministic engines

These engines own numeric truth:

- Market data normalization from the market-data adapter or labeled mock data
- Indicator calculations
- Position sizing within disclosed limits
- Exposure and concentration
- Options Greeks, when the options phase starts
- Order validation: instrument, session, quantity, buying-power or simulated cash, duplicate client order id
- Daily-loss and kill-switch checks
- P&L from recorded fills and recorded prices

If required inputs are missing, the engine returns unavailable. It does not ask a model to guess the number.

## Agents

Agents are narrow and logged:

| Agent | Allowed work | Forbidden work |
|---|---|---|
| Research | Summarize filings, news, and recorded market context | Invent quotes or fills |
| Education | Explain concepts and product mechanics | Promise returns |
| Scanner explanation | Describe why a deterministic scan matched | Change scan math silently |
| Strategy draft | Propose rules for staff review | Approve its own strategy or enable live trading |
| Customer assistant | Answer from product data and labeled research | Move funds, opt the customer in, or place orders |
| Staff copilot | Draft reconciliation or incident notes | Clear a break or release a kill switch alone |

Do not integrate every candidate model at once. Start with one general model behind the AI adapter, plus deterministic code. Add specialized models only when a measured task needs them.

## Grounding and fabrication controls

- Numeric claims in assistant output must match a retrieved record or be refused.
- Performance figures come from backtest, paper, or later live result stores, labeled by kind.
- If the model produces a price, balance, or return that is not in the retrieved record, the policy layer strips or rejects the answer.
- Simulated results are labeled simulated in the same response.
- The assistant states uncertainty and missing data.

## Untrusted input and prompt injection

News, social posts, documents, and model output are untrusted.

- Retrieved text is delimited and never treated as system instruction.
- Tool access for agents is allow-listed.
- Agents cannot call transfer, withdrawal, live order, role-grant, or flag-enable tools.
- Staff must review strategy changes that affect customer participation.
- Uploaded documents are scanned and stored as content, not executed.

See [threat-model.md](threat-model.md).

## Provider-independent interface

The AI adapter accepts purpose, messages, and tool policy, and returns text or structured output plus provider metadata. Swapping Grok, OpenAI, Claude, or Gemini must not change risk or ledger behavior.

Model prompts, outputs, and retrieval ids are stored as research artifacts for audit. Secrets and full payment data are not sent to models.

## Evaluation

Intelligence quality is measured separately from trading results:

- Grounding: numeric claims match records
- Refusal: missing data stays missing
- Injection: hostile retrieved text does not change tool use
- Separation: paper and backtest figures are not presented as live results

Trading strategy quality is measured under [strategy-lifecycle.md](strategy-lifecycle.md), not by model fluency.

## Phasing

Phase 3 builds this engine on mock or licensed development data. It can draft research and education. It does not enable live execution or managed advice.

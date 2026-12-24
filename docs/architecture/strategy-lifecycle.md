# Strategy lifecycle

## Purpose

Move a strategy from idea to paper eligibility, and later to live eligibility only after approval. Do not promise profits.

## States

```text
draft
  -> in_validation
  -> paper_eligible
  -> suspended
  -> retired

paper_eligible
  -> live_candidate     [gated]
  -> live_eligible      [gated, after legal, brokerage, and technical approval]
```

A strategy can be suspended from any eligible state by risk, compliance, or the kill switch.

## Creation

Staff or a research agent may draft a strategy. An agent cannot approve its own draft. The draft records instruments, session rules, entry and exit logic, sizing method, and risk limits.

Initial universe: U.S. stocks and ETFs.

## Validation requirements

Test for:

- Costs, spreads, slippage, liquidity
- Volatility and regime change
- Execution failure
- Look-ahead bias
- Survivorship bias
- Overfitting
- Out-of-sample and walk-forward testing

Track:

- Net returns
- Max drawdown
- Sharpe and Sortino
- Win rate
- Profit factor
- Expected value
- Risk-adjusted returns
- Exposure
- Stability
- Benchmarks

Backtest, paper, and live results stay separate. Customer-facing performance, if shown, includes losses and the fact that past results do not predict future results.

QuantConnect LEAN is the **proposed** trading engine for research and backtesting. Official research dated 2026-12-24 cites Apache 2.0 and published commercial engine use. LEAN’s engine license is not a market-data license. QuantConnect US Equity download prices are cited in [../providers/financial-infrastructure-comparison.md](../providers/financial-infrastructure-comparison.md). LEAN is not selected.

## Approval

Paper eligibility requires recorded validation artifacts and staff approval from a role that did not solely author the strategy, or an equivalent dual-control rule once staffing exists. The exact dual-control matrix needs Chris's approval if the company starts with a very small staff.

Live eligibility additionally requires the regulatory and brokerage gates. Paper approval is not live approval.

## Customer participation

For a paper-eligible strategy:

1. Customer reviews the strategy description, risks, and labeled historical or paper results.
2. Customer allocates simulated capital and sets risk limits.
3. Customer voluntarily opts in for a session, or stays out.
4. Deterministic engines size and validate paper orders within those limits.
5. Paper fills update the paper ledger.
6. Customer sees positions, P&L, and history.

If the customer does not opt in, that customer's capital is not used.

AI-assisted proposals in mode 3 still require customer approval. Automated execution is mode 5 and remains gated.

## Monitoring and retirement

Staff monitor paper results, exposure, and exceptions. A strategy that fails risk limits, data-quality checks, or validation assumptions is suspended. Retirement keeps historical records and removes the strategy from new allocations.

## Forbidden strategy content

The company does not adopt the previous organization's pooled pump-and-sell description or any strategy whose stated method is coordinated price manipulation. See [../historical/previous-organization-practice.md](../historical/previous-organization-practice.md).

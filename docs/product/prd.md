# Master product requirements

Status: initial PRD for the approved direction dated 2026-12-24. Live brokerage, deposits, and execution stay gated.

## 1. Purpose

Define what the company will build, in what order, and which behaviors are forbidden. Architecture documents under `docs/architecture/` describe how the system is intended to support these requirements.

## 2. Goals

- Give customers education, market intelligence, and a trustworthy account experience.
- Let customers review strategies, allocate simulated capital, set risk, and voluntarily opt in to daily participation.
- Show verified or clearly labeled simulated balances, positions, realized and unrealized P&L, history, statements, and tax documents when those records exist.
- Give authorized staff a command center that cannot freely move customer funds or enable live execution.
- Keep the company non-custodial: individual brokerage accounts, broker-handled custody and authorized money movement.

## 3. Non-goals for the current stage

- Accepting real customer deposits
- Live order execution
- Holding or pooling customer investment funds
- Regulated advisory or managed services
- Profit guarantees, performance fees, or withdrawal fees
- Recruitment-based access or pay
- Implementing crypto, futures, forex, or international equities
- Purchasing vendors or deploying production financial services

## 4. Users and roles

| Role | Description |
|---|---|
| Visitor | Can see public education and marketing that does not promise profits |
| Customer | Authenticated user of education, paper trading, and later brokerage-connected features |
| Staff operator | Authorized employee using the command center within assigned permissions |
| Compliance / risk | Reviews strategies, exceptions, reconciliation breaks, and incidents |
| Administrator | Manages roles, feature flags, and environment configuration; still cannot bypass fund and execution gates alone |
| System / AI agent | Service identity with least privilege; no unrestricted fund, withdrawal, or live-execution access |

Exact role names may change during implementation. The access rules in [../architecture/security-architecture.md](../architecture/security-architecture.md) are the requirement.

## 5. Customer capabilities

Customers must eventually be able to:

- Create an account and verify identity
- Open or connect a brokerage account (**gated**)
- Connect a bank (**gated**)
- Deposit and request withdrawals (**gated** for real funds; simulated equivalents allowed in the labeled paper environment)
- View verified balances, or clearly labeled simulated balances
- Allocate to eligible strategies
- Monitor positions
- View realized and unrealized P&L
- Review history
- Access statements and tax documents when the broker or company can lawfully provide them
- Use dashboard, market overview, charts, research, AI assistant, daily trading center, strategy library, scanner, watchlists, alerts, paper trading, portfolio analytics, journal, reporting, education, community, risk tools, subscriptions, and support

Not every capability ships in the first MVP. See [../planning/mvp-acceptance-criteria.md](../planning/mvp-acceptance-criteria.md) and [../planning/backlog.md](../planning/backlog.md).

## 6. Trading modes

| Mode | Requirement | Current state |
|---|---|---|
| 1. Education and market intelligence | Research, explanation, charts, scanners; no fabricated data | In scope for foundation and later data phases |
| 2. Manual trading authorized by the customer | Customer places or confirms orders | Paper first; live **gated** |
| 3. AI-assisted proposals | Customer approves; subject to regulation | Proposals may be designed; live approval-to-order **gated** |
| 4. Daily strategy participation | Review strategy, allocate, set risk, voluntarily opt in | Build first in labeled simulated environment |
| 5. Automated execution | Within risk and authorization limits | **Gated** on legal, brokerage, and technical approval |
| 6. Professionally managed services | Requires regulated entity and registrations | **Gated** |

Daily participation rules:

- Participation is voluntary. No mandatory participation and no forced reinvestment.
- Capital is authorized use of funds inside the customer's own brokerage account, or simulated capital in paper mode. It is not a company pool.
- No guaranteed returns and no fabricated profits.
- If the customer does not opt in, the system does not trade that customer's capital for that session.
- Staff or AI must not auto-buy because a customer is inactive.

Cutoff time, minimum and maximum simulated allocation, and cancellation rules are **unresolved** and need Chris's approval before they are treated as product policy. The system must support disclosed limits once those values exist.

## 7. Staff command center

Authorized staff need:

- Market monitoring and scanners
- Research and backtesting
- Paper trading
- Strategy approval
- Risk monitoring
- Reconciliation
- Compliance views
- Audit history

Staff tools record proposals, paper fills, and later live activity with time, instrument, quantity, price, and allocation. Users see the same activity record that applies to them.

No employee gets unrestricted access to customer funds, withdrawals, or live execution.

## 8. Intelligence and data integrity

- LLMs may research, interpret, summarize, educate, and produce structured reasoning.
- Prices, indicators, sizing, Greeks, exposure, order validation, and risk are deterministic calculations.
- AI must never fabricate market data, results, balances, or performance.
- News, social content, documents, and AI output are untrusted inputs.
- Displayed performance, if shown, includes losses, fees when known, and the fact that past results do not predict future results.
- Backtest, paper, and live results stay separate.

## 9. Markets

- Initial: U.S. stocks and ETFs for research and simulated trading.
- Next after foundation validation: options analytics and simulated options.
- Later: crypto, futures, forex, international equities.
- Architecture allows additional asset classes without implementing them now.

## 10. Account, money, and records

- Broker handles custody, clearing, settlement, and authorized money movement.
- Customers own their funds.
- No arbitrary withdrawal blocks.
- Displayed live balances must reconcile to brokerage records.
- Simulated balances must be clearly labeled and never credited to a real account.
- Customers receive independent records from the broker when live accounts exist, not only an in-app figure.

Details: [../architecture/account-lifecycle.md](../architecture/account-lifecycle.md), [../architecture/money-movement.md](../architecture/money-movement.md), [../architecture/reconciliation.md](../architecture/reconciliation.md).

## 11. Security and compliance requirements

Design for MFA, RBAC, data isolation, encryption, secret management, KYC, AML responsibilities, reconciliation, tamper-evident audit, authorization records, approval workflows, duplicate-order prevention, order validation, exposure and daily-loss limits, kill switches, fraud detection, monitoring, incident response, backup, retention, privacy, and regulatory feature flags.

Do not enable regulated advisory, live automated trading, or managed services until legal and regulatory requirements exist.

Details: [../architecture/security-architecture.md](../architecture/security-architecture.md), [../compliance/regulatory-dependency-register.md](../compliance/regulatory-dependency-register.md).

## 12. Strategy validation requirements

Test for costs, spreads, slippage, liquidity, volatility, regime change, execution failure, look-ahead bias, survivorship bias, overfitting, out-of-sample and walk-forward testing.

Track net returns, max drawdown, Sharpe, Sortino, win rate, profit factor, expected value, risk-adjusted returns, exposure, stability, and benchmarks.

Details: [../architecture/strategy-lifecycle.md](../architecture/strategy-lifecycle.md).

## 13. Platform requirements

- Professional web experience first; mobile is part of the customer product and follows the web foundation.
- Provider-independent interfaces for brokerage, market data, and AI.
- Environments that keep paper, staging, and any future live configuration separate.
- Regulatory feature flags that default live money and live execution to off.

Proposed stack items are listed in [../architecture/system-architecture.md](../architecture/system-architecture.md) and remain **proposed**.

## 14. Constraints

- Do not purchase services, create paid infrastructure, accept real deposits, execute live trades, enter commercial agreements, or deploy production financial services without Chris's explicit approval.
- Do not invent provider pricing, eligibility, licensing, or API behavior.
- Determine what a future brokerage partner already includes so infrastructure is not duplicated. Official research dated 2026-12-24 is cited in the provider comparisons. No partner is selected.

## 15. Acceptance of this PRD

This PRD is accepted as the working requirements baseline for documentation and the later simulated MVP. Changes to custody, live trading, revenue types, or regulatory posture need Chris's approval.

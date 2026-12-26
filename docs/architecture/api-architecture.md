# API architecture

## Status

This document is the design contract. A FastAPI server still runs locally from `apps/api`. The Next.js app also serves the same simulated routes under `/backend` so a published tester URL can run without a separate FastAPI process. Some implemented routes use unversioned paths such as `/auth/login` and `/paper/account`; the generated FastAPI OpenAPI document at `/openapi.json` remains the local running contract. When implementation and this design disagree, update this document in the same pull request or record an ADR proposal. See [../decisions/0012-hosted-tester-api.md](../decisions/0012-hosted-tester-api.md).

Contract locations are listed in [../api/README.md](../api/README.md).

Live brokerage, deposit, withdrawal, and execution endpoints exist in the design so clients and flags can be built safely. Those endpoints remain **gated** and must refuse live action while flags are off. The current build refuses live orders.

## Style

- HTTPS JSON API, versioned under `/v1`.
- Resource-oriented routes for accounts, strategies, participation, paper orders, and staff review.
- WebSockets (**proposed**) for quotes, paper order updates, and staff monitoring. Polling is an acceptable fallback.
- Provider-independent application resources. Broker-specific payloads stay inside adapters.
- Idempotency-Key required on paper money movement, paper orders, and any later live transfer or order.

## Authentication and authorization

- Customer and staff authenticate; MFA is required for staff and for sensitive customer actions.
- Every request resolves a principal and role set.
- Customer routes filter by the authenticated customer. Staff routes check permission and write an audit event.
- Service identities for the intelligence engine can read market and research inputs and write research artifacts. They cannot call withdrawal, live transfer, or live execution routes.

## Error and integrity conventions

- `409` on idempotency replay with a different body.
- `423` or a dedicated problem type when a kill switch or regulatory flag blocks the action.
- Simulated resources include `"environment": "simulated"` and a human-readable label.
- Missing market data returns an explicit unavailable state. The API does not invent prices.

## Customer resources

| Method and path | Purpose | Gate |
|---|---|---|
| `POST /v1/auth/session` | Sign in | Foundation |
| `POST /v1/auth/mfa` | MFA challenge | Foundation |
| `GET /v1/me` | Profile and entitlements | Foundation |
| `GET /v1/paper/account` | Simulated account and labeled balances | Phase 4 |
| `POST /v1/paper/deposits` | Simulated deposit | Phase 4 |
| `POST /v1/paper/withdrawals` | Simulated withdrawal request | Phase 4 |
| `GET /v1/paper/activity` | Simulated history | Phase 4 |
| `GET /v1/market/overview` | Market overview from adapter or mock | Phase 2 |
| `GET /v1/instruments/{id}/bars` | Chart bars | Phase 2 |
| `GET /v1/strategies` | Eligible strategy library | Phase 4 |
| `POST /v1/allocations` | Allocate simulated capital and risk limits | Phase 4 |
| `POST /v1/participation/{date}/opt-in` | Voluntary daily opt-in | Phase 4 |
| `GET /v1/practice/session` | Latest labeled sample practice session | Phase 4 |
| `POST /v1/participation/{date}/join` | One-tap simulated practice join for that session | Phase 4 |
| `GET /v1/participation/{date}/practice` | Own practice-join status; does not settle | Phase 4 |
| `GET /v1/participation/{date}/result` | Own simulated practice result after returning later | Phase 4 |
| `POST /v1/participation/{date}/cancel` | Cancel opt-in before cutoff | Phase 4 |
| `POST /v1/paper/orders` | Manual paper order authorized by the customer | Phase 4 |
| `GET /v1/portfolio` | Positions and P&L, labeled by environment | Phase 4 |
| `POST /v1/research/ask` | AI assistant; returns labeled model output | Phase 3 |
| `GET /v1/statements` | Statements when available | Paper statements in simulation; live statements gated |
| `POST /v1/brokerage/link` | Start brokerage onboarding | **Gated** |
| `POST /v1/transfers` | Real deposit or withdrawal request | **Gated** |
| `POST /v1/orders` | Live order | **Gated** |

## Staff resources

| Method and path | Purpose |
|---|---|
| `GET /v1/staff/participation` | Who opted in and for how much |
| `POST /v1/staff/strategies/{id}/submit` | Submit strategy for approval |
| `POST /v1/staff/strategies/{id}/approve` | Risk or compliance approval |
| `GET /v1/staff/reconciliation` | Breaks and run status |
| `POST /v1/staff/kill-switch` | Engage or release with audit |
| `GET /v1/staff/audit` | Audit query |

Staff approval of a strategy does not by itself enable live execution.

## WebSocket channels (proposed)

- `market.quotes` — licensed or mock quotes, with source and delay labels
- `paper.orders` — paper order and fill updates for the authenticated customer
- `staff.risk` — exposure and kill-switch state for authorized staff

## Adapter contracts

Brokerage adapter methods, all live-gated except explicit sandbox methods if a sandbox is later approved:

- `getAccount`, `getBalances`, `getPositions`, `listActivities`
- `requestTransfer`, `getTransfer`
- `submitOrder`, `cancelOrder`, `getOrder`

Market data adapter:

- `getQuote`, `getBars`, `getInstrument`, `getSession`

AI adapter:

- `complete` with provider, model, and purpose
- No adapter method may write balances or submit orders

## Versioning and compatibility

- Breaking changes require `/v2` or a documented deprecation window.
- Feature flags are returned on `GET /v1/me` so clients hide gated actions.
- Clients must treat unknown flags as disabled.

## Security requirements on the API

See [security-architecture.md](security-architecture.md). The API enforces RBAC, rate limits, audit, duplicate-order prevention, and deterministic order validation. AI routes treat model output as untrusted and never as a balance or fill source.

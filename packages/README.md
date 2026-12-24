# Shared packages (planned)

Status: placeholder map. Shared domain code currently lives inside `apps/api` and `apps/web`.

| Package | Planned role | Where the code lives today |
|---|---|---|
| [shared](shared/README.md) | Shared types and utilities | Split across API schemas and web helpers |
| [trading](trading/README.md) | Paper and later gated order handling | `apps/api/app/finance` and paper routes |
| [brokerage](brokerage/README.md) | Provider-independent brokerage adapter | `apps/api/app/providers/brokerage.py` |
| [risk](risk/README.md) | Deterministic validation, exposure, limits | `apps/api/app/intelligence/risk.py` |
| [compliance](compliance/README.md) | Audit, flags, regulatory gates | API audit, roles, and live-flag checks |
| [billing](billing/README.md) | Subscription entitlements; live charges gated | Not implemented |

Do not extract these packages in a drive-by change. Extraction needs its own pull request and must keep the local app running.

# Progress tracker

Last updated: 2026-12-25.

`main` currently includes the merged simulated foundation through phone and tablet tester layouts, the hosted tester API, registration sign-in, and the brighter tester restyle. A follow-up branch adds the approved tester practice flow: stocks and trends first, one tap to join the day's simulated trade, and a later own-account practice result. Live trading, real deposits, paid market data, and paid AI remain disabled. Nothing is published by that work.

## Phase status

| Phase | Status | Notes |
|---|---|---|
| 1. Company and technical foundation | In progress | Docs, local auth, roles, labeled stubs, CI, the simulated web/API, and shared-repo collaboration docs are on `main`. MFA, kill switch, versioned migrations, and GitHub `main` protection are still open. |
| 2. Financial data infrastructure | In progress | Synthetic labeled sample data, validation, storage, and basic indicators are on `main`. No paid market-data contract. |
| 3. Proprietary intelligence engine | In progress | Deterministic analysis and risk math are on `main`. AI stays unavailable unless the local mock is enabled. Grounding rejects invented figures. |
| 4. Simulated financial infrastructure | In progress | Paper accounts, labeled simulated deposits and withdrawals, ledger, allocations, daily opt-in, portfolio, and reconciliation are on `main`. |
| 5. Internal command center | In progress | Staff strategy lifecycle, paper performance, risk, and audit views are on `main`. Staff cannot move customer money or place live orders. Scanner and backtesting records remain later. |
| 6. Customer web and mobile platform | In progress | Tester-ready simulated web is on `main`: login, labeled paper balances, daily opt-in, history, disclosures, phone and tablet layouts, and the brighter restyle. A hosted `/backend` API serves the tester URL without FastAPI. The approved practice join-and-result tester flow is in review. Expo is documented as next. |
| 7. Private beta and validation | Not started | Gated |
| 8. Authorized commercial services | Not started | Gated |

## Recent merges on `main`

| PR | Result |
|---|---|
| [#2](https://github.com/jdc7298/CJC_Trade_IO/pull/2) | Phase 1 local foundation with auth, roles, and labeled stubs |
| [#3](https://github.com/jdc7298/CJC_Trade_IO/pull/3) | Labeled synthetic market data foundation |
| [#5](https://github.com/jdc7298/CJC_Trade_IO/pull/5) | Deterministic intelligence engines and grounded local AI mock |
| [#6](https://github.com/jdc7298/CJC_Trade_IO/pull/6) | Simulated paper ledger, allocations, and reconciliation |
| [#7](https://github.com/jdc7298/CJC_Trade_IO/pull/7) | Staff command center for paper strategy review |
| [#8](https://github.com/jdc7298/CJC_Trade_IO/pull/8) | Tester-ready customer web |
| [#9](https://github.com/jdc7298/CJC_Trade_IO/pull/9) | Shared repository collaboration for Grok, ChatGPT, and Codex |
| [#10](https://github.com/jdc7298/CJC_Trade_IO/pull/10) | Phone and tablet layouts for the tester web |

[#1](https://github.com/jdc7298/CJC_Trade_IO/pull/1) is still open. Its architecture documents were later imported onto `main` through the foundation merges. Do not treat PR 1 as the current source of truth without comparing it to `main`.

## Documentation checklist

| Item | Status |
|---|---|
| Docs index | Done |
| Vision | Done |
| Master PRD | Done |
| Business model and revenue | Done |
| System architecture | Done |
| ADRs | Done through 0010; 0011 records the shared-repo collaboration workflow; 0012 proposes hosting the tester API in Next.js |
| Repository structure | Updated for the running app and the planned modular monorepo |
| Database schema and ER model | Done; versioned migrations still planned |
| API architecture | Done as design contract; running OpenAPI is served by the local API |
| AI intelligence engine | Done |
| Brokerage comparison | Done; cited from official research dated 2026-12-24; no provider selected |
| Market data comparison | Done; cited from official research dated 2026-12-24; no vendor selected |
| Financial infrastructure | Done; cited from official research dated 2026-12-24; no vendor selected |
| Account lifecycle | Done |
| Money movement | Done |
| Reconciliation | Done |
| Strategy lifecycle | Done |
| Security architecture | Done |
| Threat model | Done |
| Regulatory dependency register | Done |
| Risk register | Done |
| Cost estimates | Done; brokerage, market-data, and financial-infrastructure published figures cited; unpublished prices remain unknown |
| Roadmap | Done |
| Backlog | Updated to current simulated-build reality |
| Testing strategy | Done; CI currently runs `api-tests` and `web-lint` |
| Deployment strategy | Done; nothing is deployed |
| Collaboration workflow | Added: `AGENTS.md` and `docs/operations/collaboration.md`. GitHub `main` protection is still not applied. |
| MVP acceptance criteria | Done |
| Progress tracker | Done |
| Historical practice label | Done |
| GitHub `main` protection | Not applied. Rechecked 2026-12-24: protection and ruleset writes still return HTTP 403 |

## Implementation

The current simulated build uses synthetic sample bars labeled as not live market data. Customer web and staff screens run from `apps/web`. Local pytest still uses FastAPI in `apps/api`. The Next.js app also serves `/backend` for a hosted tester URL.

## Next documentation updates

- Keep provider comparisons aligned if later official research changes eligibility or pricing.
- Record Chris's decisions on open questions.
- Record whether `main` protection has been enabled by a repository admin.
- Record whether the shared `develop` branch exists on the remote.
- Update this tracker as each simulated increment lands.

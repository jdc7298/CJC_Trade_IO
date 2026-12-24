# Progress tracker

Last updated: 2026-12-24.

## Phase status

| Phase | Status | Notes |
|---|---|---|
| 1. Company and technical foundation | In progress | Architecture docs imported. Local auth, roles, and labeled stubs exist on the foundation branch. |
| 2. Financial data infrastructure | In progress | Synthetic labeled sample data, validation, storage, and basic indicators. No paid market-data contract. |
| 3. Proprietary intelligence engine | In progress | Deterministic analysis and risk math; AI unavailable unless local mock; grounding rejects invented figures |
| 4. Simulated financial infrastructure | In progress | Paper accounts, labeled simulated deposits/withdrawals, ledger, allocations, daily opt-in, portfolio, reconciliation |
| 5. Internal command center | In progress | Staff strategy lifecycle, paper performance, risk and audit views; staff cannot move customer money or place live orders |
| 6. Customer web and mobile platform | In progress | Tester-ready simulated web: login, labeled paper balances, daily opt-in, history, phone and tablet layouts, and disclosures that this is not live trading and not real money. Expo documented as next. |
| 7. Private beta and validation | Not started | Gated |
| 8. Authorized commercial services | Not started | Gated |

## Documentation checklist

| Item | Status |
|---|---|
| Docs index | Done |
| Vision | Done |
| Master PRD | Done |
| Business model and revenue | Done |
| System architecture | Done |
| ADRs | Done |
| Repository structure | Done |
| Database schema and ER model | Done |
| API architecture | Done |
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
| Backlog | Done |
| Testing strategy | Done |
| Deployment strategy | Done |
| MVP acceptance criteria | Done |
| Progress tracker | Done |
| Historical practice label | Done |

## Implementation

Live trading, real deposits, paid market data, and paid AI remain disabled. Current simulated build uses synthetic sample bars labeled as not live market data.

## Next documentation updates

- Keep provider comparisons aligned if later official research changes eligibility or pricing.
- Record Chris's decisions on open questions.
- Update this tracker as each simulated increment lands.

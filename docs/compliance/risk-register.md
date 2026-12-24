# Risk register

Scores are qualitative for planning: High, Medium, Low. They are not a formal residual-risk acceptance.

| ID | Risk | Impact | Likelihood now | Mitigation | Owner |
|---|---|---|---|---|---|
| K1 | Building a custodial or pooled funds design by accident | High | Low if ADR 0001 is followed | Non-custodial architecture; no company wallet for investment funds | Architecture |
| K2 | Enabling live deposits or execution before approval | High | Medium without flags | Flags default off; gated APIs; Chris approval | Engineering / Chris |
| K3 | Displayed balances that cannot be reconciled | High | Medium | Reconciliation; unverified labeling; no plug figures | Engineering |
| K4 | Simulated profit shown as real | High | Medium | Labels; separate stores; no credit to live accounts | Product |
| K5 | AI fabricates prices, fills, or performance | High | Medium | Deterministic engines; grounding checks | Intelligence |
| K6 | Prompt injection causes tool abuse | High | Medium | Untrusted inputs; no fund tools for agents | Security |
| K7 | Staff or agent unrestricted access to funds | High | Low if RBAC holds | Least privilege; audit; dual control | Security |
| K8 | Strategy overfitting presented as expected results | High | Medium | Validation suite; separate backtest/paper/live; no profit promises | Research |
| K9 | Unlicensed advice or automation | High | Medium | Mode gates; legal review | Chris / counsel |
| K10 | Vendor ineligible or terms unknown | High | Medium after cited research; eligibility still unconfirmed | Cited comparisons; no purchase; confirm eligibility in writing | Research |
| K11 | Market data license does not allow customer display | High | Medium | Personal plans do not cover customer display; commercial license required before customer charts | Research |
| K12 | Duplicate or invalid orders | High | Medium | Idempotency; validation | Engineering |
| K13 | Withdrawal friction or locked principal reintroduced | High | Low if PRD holds | Explicit prohibited flows | Product |
| K14 | Referral or community features affect funds or access | High | Medium if poorly designed | Invites cannot change rights | Product |
| K15 | Secret or credential leak | High | Medium | Secret manager; no chat credentials | Security |
| K16 | Reconciliation or backup not tested | Medium | Medium | Testing strategy; restore tests | Engineering |
| K17 | Scope creep into crypto or options too early | Medium | Medium | ADR 0004 phasing | Product |
| K18 | Paid infrastructure created without approval | Medium | Medium | Cited list prices where published; purchase gate | Chris |
| K19 | Small-team dual control not feasible | Medium | High at start | Open question for Chris | Chris |
| K20 | Public materials copy previous-organization claims | High | Low if docs followed | Historical labeling; marketing review | Product |
| K21 | Kill switch missing or untested | High | Medium until built | Required control; tests | Engineering |
| K22 | Customer support social engineering | Medium | Medium | Runbooks; no credential handling | Operations |

## Review

Update this register when provider research lands, when the MVP is implemented, and before private beta.

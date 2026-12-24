# Prioritized backlog

Priority is for the simulated company build. Live items stay listed so they are not forgotten, and they remain gated.

## P0 — Foundation and safety

1. Keep this documentation current with approved direction.
2. Application foundation: auth, sessions, MFA hooks, roles, customer isolation. (Separate implementation workstream.)
3. Feature flags with live brokerage, deposits, withdrawals, execution, and automation default off.
4. Audit log for auth, roles, flags, and later financial actions.
5. Kill switch design and tests.
6. Mock brokerage, market-data, and AI adapters.

## P1 — Data and intelligence

7. Instrument master for U.S. stocks and ETFs.
8. Market data ingest from mock data, then licensed development data when approved.
9. Deterministic indicators and unavailable-data handling.
10. Research artifact store and customer assistant with grounding checks.
11. Prompt-injection tests.

## P2 — Simulated money and participation

12. Paper account and labeled simulated balances.
13. Simulated deposits and withdrawals.
14. Balanced paper ledger.
15. Paper orders, fills, positions, realized and unrealized P&L.
16. Strategy library with paper-eligible versions.
17. Allocation, risk limits, voluntary daily opt-in, and cancel.
18. History and portfolio views.
19. Paper reconciliation and break workflow.

## P3 — Staff desk

20. Participation blotter.
21. Strategy approval and suspension.
22. Risk monitor and exposure.
23. Reconciliation console.
24. Compliance and audit views.
25. Backtesting job records with validation metrics.

## P4 — Customer platform completeness

26. Dashboard, watchlists, alerts, journal, education, community invites with no economic rights.
27. Subscription entitlement model, without live charges until billing is approved.
28. Mobile client after web flows are stable.
29. Options analytics and simulated options after foundation validation.

## P5 — Gated commercial work

30. Official provider selection package.
31. Brokerage sandbox integration, if approved.
32. KYC/AML onboarding, if approved.
33. Live funding and withdrawals, if approved.
34. Live manual orders, if approved.
35. AI-assisted live proposals, if regulation allows.
36. Automated execution, if approved.
37. Managed services, only after registrations exist.
38. Paid referral program, only after legal review.

## Explicitly not on the backlog

- Pooled accounts
- Guaranteed returns
- Withdrawal fees or locked principal
- Recruitment compensation
- Crypto funding path
- Copying previous-organization branding or strategy language

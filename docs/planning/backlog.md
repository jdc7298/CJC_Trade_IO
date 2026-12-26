# Prioritized backlog

Priority is for the simulated company build. Live items stay listed so they are not forgotten, and they remain gated.

Last updated: 2026-12-25, after the approved tester practice join-and-result flow.

## Done in the current simulated build

- Architecture and product documentation set
- Local auth, customer and admin roles, and customer isolation checks
- Live trading flag default off; live order routes refuse
- Audit events for auth, roles, and staff actions
- Mock brokerage, market-data, and AI adapters
- Synthetic labeled market data, validation, storage, and basic indicators
- Deterministic analysis and risk math; grounded local AI mock
- Paper accounts, labeled simulated deposits and withdrawals, balanced ledger
- Paper orders, portfolio, allocations, voluntary daily opt-in and cancel
- Tester practice flow: stocks and trends first, one-tap simulated join, later own-account practice result
- Paper reconciliation
- Staff strategy review, paper performance, participation, risk, and audit views
- Tester-ready customer web: login, register, dashboard, research, charts, daily opt-in, paper trading, account history, disclosures
- Phone and tablet layouts for the customer, staff, and admin web screens
- Shared-repo collaboration docs: `AGENTS.md`, branch prefixes, pull request rules, ADR 0011
- Hosted tester API in the Next.js app, with platform Postgres declared for a later publish. ADR 0012 is Proposed. Nothing is published by that change.

## P0 — Foundation and safety still open

1. Keep documentation current with approved direction and landed code.
2. GitHub `main` protection still needs a repository admin to turn it on. Collaboration docs already landed. After this refresh, create `develop` from current `main` if it does not exist.
3. MFA enrollment and challenge for staff and sensitive customer actions.
4. Broader feature-flag surface beyond `LIVE_TRADING_ENABLED`, with live brokerage, deposits, withdrawals, execution, and automation default off.
5. Kill switch design and tests.
6. Versioned database migrations in `db/migrations`. Current local startup still uses `create_all`.

## P1 — Data and intelligence still open

7. Instrument master expansion beyond the current synthetic universe, still U.S. stocks and ETFs.
8. Licensed development market data, only when Chris approves a vendor account.
9. Research artifact store beyond the current grounded ask path.
10. Prompt-injection tests.

## P2 — Simulated money and participation still open

11. Remaining MVP gaps against [mvp-acceptance-criteria.md](mvp-acceptance-criteria.md), including MFA and kill switch.
12. Policy numbers for daily participation cutoff, min/max allocation, and cancellation window, after Chris approves them.

## P3 — Staff desk still open

13. Scanner, backtesting job records, and fuller compliance console.
14. Dual-control rule if author and approver cannot be separated.

## P4 — Customer platform completeness

15. Watchlists, alerts, journal, education beyond the placeholder, community invites with no economic rights.
16. Subscription entitlement model, without live charges until billing is approved.
17. Mobile client after web flows are stable. Another increment owns the Expo foundation; do not start a second mobile app.
18. Phone and tablet layouts for the current customer web landed on `main`. Further Expo work belongs on its own branch. Do not restyle the customer web as a substitute for the Expo app.
19. Options analytics and simulated options after foundation validation.
20. Split toward the modular monorepo in [../architecture/repository-structure.md](../architecture/repository-structure.md), one safe extraction at a time.

## P5 — Gated commercial work

21. Official provider selection package.
22. Brokerage sandbox integration, if approved.
23. KYC/AML onboarding, if approved.
24. Live funding and withdrawals, if approved.
25. Live manual orders, if approved.
26. AI-assisted live proposals, if regulation allows.
27. Automated execution, if approved.
28. Managed services, only after registrations exist.
29. Paid referral program, only after legal review.

## Explicitly not on the backlog

- Pooled accounts
- Guaranteed returns
- Withdrawal fees or locked principal
- Recruitment compensation
- Crypto funding path
- Copying previous-organization branding or strategy language

# Mobile foundation

Status: next. The customer web is the current tester surface on `main`.

Phone and tablet layouts for that web tester landed in pull request #10. Testers can use login, dashboard, research, charts, daily opt-in, paper trading, education, account history, staff, and admin at those widths.

Expo can run locally without a paid Expo account. A later increment can add an Expo app in `apps/mobile` that talks to the same labeled simulated API. A placeholder README is already at `apps/mobile/README.md`.

Expo foundation work belongs on its own branch. Other tools must not start a second mobile app, and must not restyle the customer web as a substitute for Expo.

This note does not authorize paid mobile services, app-store accounts, or live trading.

# Web app

Next.js customer, staff, and admin screens for CJC Trade IO. The same app serves the simulated tester API under `/backend`, so a published web URL can run login and the paper flows without a separate FastAPI process.

Declare platform Postgres with `cursor-app.json`. Schema SQL lives in `migrations/`. Local runs without `DATABASE_URL` use PGlite in `.pglite/`.

Run instructions are in the repository root `README.md`. Live trading stays disabled. Seeded passwords stay off the login screen. A published app generates a session secret at runtime and stores it in the app database.

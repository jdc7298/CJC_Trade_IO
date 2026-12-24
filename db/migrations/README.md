# Database migrations (planned)

Status: placeholder for the local FastAPI process. That API currently creates tables with SQLAlchemy `create_all`.

The hosted Next.js tester app applies additive SQL from [`apps/web/migrations/`](../../apps/web/migrations/). Versioned migrations for the local FastAPI process still belong in this folder. Standards are in [docs/operations/collaboration.md](../../docs/operations/collaboration.md) and the logical schema is in [docs/architecture/database-schema.md](../../docs/architecture/database-schema.md).

Do not put production dumps or secrets here.

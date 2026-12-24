# API contract files

The design contract is [../architecture/api-architecture.md](../architecture/api-architecture.md).

The local running contract is the FastAPI OpenAPI document served by the local API at `/openapi.json` and `/docs`. The Next.js app also serves the same simulated JSON routes under `/backend` for a hosted tester URL. See [../decisions/0012-hosted-tester-api.md](../decisions/0012-hosted-tester-api.md).

Add a checked-in OpenAPI file in this folder when the surface is large enough that the design document and generated schema need a separate source of truth. Until then, update the architecture document in the same pull request as any API behavior change.

# Deployment strategy

## Status

The local simulated application exists in this repository. Nothing in this document deploys it. Production financial services stay undeployed until approval.

A later tester URL may host the Next.js app and platform Postgres. That hosting path is proposed in [../decisions/0012-hosted-tester-api.md](../decisions/0012-hosted-tester-api.md). Publishing a simulated tester is not production financial deployment, and it still requires an explicit publish step. Live flags stay off.

## Environments

Development, staging, and production stay separate. They do not share databases, secrets, or hostnames.

| Environment | Deploy trigger | Data | Live flags |
|---|---|---|---|
| Local | Developer or coding tool | Mock or synthetic labeled data | Off |
| Development | Shared non-production integration, once a host is approved | Mock or licensed development data | Off |
| Staging | Release candidate | Simulated | Off |
| Production | Explicit approval | Simulated until live gates open | Off until Chris and required reviews approve |

Coding tools may run the local environment. They must not deploy staging or production unless Chris explicitly asks.

## Delivery path

- GitHub for source control
- GitHub Actions for CI: `api-tests` and `web-lint` now run on pull requests and on pushes to `main`. After `develop` exists, the same checks run on pushes to `develop`. There is no deployment workflow.
- Docker images (**proposed**)
- AWS or alternative (**proposed**)
- Sentry for errors (**proposed**)

None of these paid services are authorized for purchase by this document.

Shared branch, review, and credential rules are in [collaboration.md](collaboration.md).

## Release rules

- Pull request required
- CI tests required: `api-tests` and `web-lint`
- `main` should be protected so those checks and a review are enforced; see [collaboration.md](collaboration.md)
- Database migrations reviewed with the schema document
- Feature flags for live brokerage, deposits, withdrawals, execution, and automation remain off
- Secrets injected by the environment, never baked into images
- Simulated labeling verified in the release candidate
- Rollback plan for application and migrations

## Promotion to any live financial capability

A separate approval package is required:

- Official provider research cited
- Legal and regulatory review
- Brokerage agreement, if live accounts are in scope
- Security review and threat-model update
- Reconciliation proven against broker sandbox or equivalent approved evidence
- Chris's explicit approval

Until that package exists, production, if later stood up for a private simulated beta, still runs with live flags off.

## Configuration

Environment configuration includes flag defaults, adapter selection (`mock` until a vendor is approved), and log redaction. Changing a live flag is an audited admin action and still does not override the approval requirement.

## Mobile

Mobile deployment to app stores is later and needs its own review. A store build must not enable live money movement while flags are off.

# Deployment strategy

## Status

No application is deployed by this documentation change. Production financial services stay undeployed until approval.

## Environments

| Environment | Deploy trigger | Data | Live flags |
|---|---|---|---|
| Local | Developer | Mock | Off |
| Development | Merge to main or manual, once CI exists | Mock or licensed development data | Off |
| Staging | Release candidate | Simulated | Off |
| Production | Explicit approval | Simulated until live gates open | Off until Chris and required reviews approve |

## Proposed delivery path

- GitHub for source control
- GitHub Actions for CI (**proposed**)
- Docker images (**proposed**)
- AWS or alternative (**proposed**)
- Sentry for errors (**proposed**)

None of these paid services are authorized for purchase by this document.

## Release rules

- Pull request required
- CI tests required once they exist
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

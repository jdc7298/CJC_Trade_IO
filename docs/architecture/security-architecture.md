# Security architecture

## Objectives

Protect customer data, authorization records, simulated and later live financial actions, and the integrity of market and performance figures. Design for the controls named in the approved direction.

## Identity and access

- MFA for staff and for sensitive customer actions
- RBAC with least privilege
- Per-customer data isolation
- Staff access through named accounts, not shared logins
- Service identities for jobs and agents, scoped to required tools
- No employee or AI agent gets unrestricted access to customer funds, withdrawals, or live execution

Proposed roles are listed in [../product/prd.md](../product/prd.md). Admin can configure the system and still cannot unilaterally enable live money movement if dual control is required. Dual-control staffing is an open question.

## Data protection

- Encryption in transit
- Encryption at rest for databases, backups, and object storage
- Secret management outside source control
- No credentials in chat, tickets, or screenshots
- Privacy minimization: collect KYC data only when live onboarding is approved and a responsible party is defined
- Retention and deletion rules need legal review before production

## Application controls

- Server-side authorization on every API route
- Idempotency on money and order requests
- Duplicate-order prevention via client order ids
- Deterministic order validation
- Exposure and daily-loss limits
- Kill switches
- Regulatory feature flags defaulting live paths off
- Rate limits and abuse detection
- Secure session handling and CSRF protection on cookie sessions

## Financial action path

```text
request
  -> authenticate and MFA if required
  -> authorize role and customer ownership
  -> check feature flag and kill switch
  -> check customer authorization record
  -> deterministic risk and validation
  -> idempotent post or adapter call
  -> audit event
```

AI output may appear earlier as a proposal. It is not a step that can skip authorization or risk.

## Audit

Tamper-evident audit covers:

- Sign-in and MFA events
- Role grants
- Consent acceptance
- Allocation and opt-in
- Order submission and cancel
- Simulated and later live money requests
- Strategy approval and suspension
- Reconciliation break clearance
- Feature flag and kill-switch changes

Audit records include actor, time, action, entity, and a hash chain or equivalent.

## Monitoring and response

- Centralized logs without secrets or full account numbers
- Error monitoring (**proposed** Sentry)
- Alerts on auth anomalies, flag changes, reconciliation breaks, and kill-switch use
- Incident response runbook before private beta
- Backup and restore tests for the application database

## Untrusted content

News, social, documents, and AI output are untrusted. See [threat-model.md](threat-model.md) and [ai-intelligence-engine.md](ai-intelligence-engine.md).

## Environment separation

Development, staging, and production credentials are separate. Live brokerage credentials, if later issued, exist only in the approved environment and are unused while flags are off.

## Repository credential rules

- Do not commit `.env`, tokens, private keys, or vendor secrets.
- `.env.example` is for local development defaults only.
- Coding tools must not paste secrets into pull requests, issues, screenshots, or chat.
- GitHub secret scanning and push protection stay enabled.
- Shared collaboration rules are in [../operations/collaboration.md](../operations/collaboration.md).

## Current prohibition

This architecture is a design requirement. It is not authorization to deploy production financial services.

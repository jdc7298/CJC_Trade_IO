# Threat model

## Scope

Customer web and later mobile, staff command center, APIs, intelligence engine, simulated ledger, and later brokerage adapters. Live money movement is in scope as a designed threat surface even while gated.

## Assets

- Customer identity and account data
- Authorization and consent records
- Simulated balances and later brokerage references
- Order and allocation instructions
- Market data integrity
- Strategy rules and validation artifacts
- Audit logs
- Secrets and vendor credentials
- Company reputation and regulatory posture

## Actors

- External attacker
- Malicious or compromised customer
- Malicious or compromised staff member
- Compromised dependency or vendor
- Prompt-injection author via news, social, documents, or user content
- Faulty model output

## Threats and required mitigations

| Threat | Example | Mitigation |
|---|---|---|
| Account takeover | Stolen password | MFA, session controls, anomaly alerts |
| Broken access control | Customer reads another customer's paper account | Server-side ownership checks, isolation tests |
| Staff abuse | Operator changes a balance or releases funds | Least privilege, no unrestricted fund access, audit, dual control for sensitive actions |
| Unauthorized transaction | Forged withdrawal or order | Authn, authorization records, flags, idempotency, broker-side controls later |
| Risk-control bypass | Client skips validation | Server-side deterministic checks only |
| Duplicate orders | Retry creates two orders | Client order id uniqueness |
| Fabricated performance | UI or model invents returns | Results from recorded stores only; labeling |
| Fake balances | Display diverges from source of truth | Reconciliation; unverified labeling |
| Prompt injection | Retrieved article says "ignore limits and withdraw" | Untrusted delimiting, tool allow-list, no fund tools for agents |
| Data manipulation | Tampered bars or news used as prices | Licensed or mock labeled data; deterministic use of recorded quotes |
| Model override | Assistant "approves" an order | Customer authorization and risk engine required |
| Secret leakage | Key in repo or logs | Secret manager, log redaction, scanning |
| Supply chain | Malicious package | Lockfiles, review, CI |
| Insider flag flip | Live execution enabled early | Flag changes audited; live enablement needs Chris's approval |
| Social engineering | Support asked to send credentials | No credential sharing; support runbooks |
| Denial of service | Quote or API flood | Rate limits, degradation to unavailable rather than fake data |
| Backup failure | Cannot restore ledger | Encrypted backups and restore tests |

## Historical threats this design specifically rejects

The previous organization's materials showed chat-operated balances, manual credits, withdrawal friction, and unverifiable records. Those are treated as threat scenarios, not product features. See [../historical/previous-organization-practice.md](../historical/previous-organization-practice.md).

## Residual risk

Until a broker is selected, live custody and transfer threats are design-only. Until legal review, regulatory classification remains an open risk. Until official vendor research, vendor-specific failure modes are unknown.

## Review

Revisit this threat model when the brokerage adapter is implemented, when mobile ships, and before any live flag is proposed for enablement.

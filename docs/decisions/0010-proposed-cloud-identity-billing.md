# ADR 0010: Cloud, identity, AML, billing, and bank connectivity

- Status: Proposed
- Date: 2026-12-24

## Context

The approved direction lists systems to evaluate, not purchase: Plaid; brokerage ACH; brokerage KYC or Persona; brokerage compliance or Alloy; Stripe subject to approval; Mercury or similar; QuickBooks Online; internal reconciliation or Modern Treasury; AWS or alternative.

Official eligibility and pricing are pending research. What the brokerage partner already includes is also pending.

## Proposal

- Prefer broker-provided KYC, AML, ACH, statements, and tax documents when the selected partner includes them.
- Evaluate Plaid only if the funding design needs separate bank connectivity.
- Evaluate Stripe for subscription billing only, after approval.
- Evaluate AWS or an alternative for cloud, with no paid production financial deployment until approval.
- Keep company operating banking and accounting separate from customer brokerage records.

## Consequences

- Documentation and the simulated MVP can proceed with mocks.
- No vendor account, paid plan, or commercial agreement is authorized by this ADR.

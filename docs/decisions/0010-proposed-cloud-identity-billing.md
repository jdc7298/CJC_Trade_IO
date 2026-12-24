# ADR 0010: Cloud, identity, AML, billing, and bank connectivity

- Status: Proposed
- Date: 2026-12-24

## Context

The approved direction lists systems to evaluate, not purchase: Plaid; brokerage ACH; brokerage KYC or Persona; brokerage compliance or Alloy; Stripe subject to approval; Mercury or similar; QuickBooks Online; internal reconciliation or Modern Treasury; AWS or alternative.

Official financial-infrastructure research dated 2026-12-24 is cited in [../providers/financial-infrastructure-comparison.md](../providers/financial-infrastructure-comparison.md). AWS commercial terms were outside that research and remain unknown.

## Proposal

Evaluation order, not a purchase:

- Prefer broker-provided KYC, AML, ACH, statements, and tax documents when the selected partner includes them.
- Evaluate Plaid as the bank-link path when the broker documents Plaid processor tokens. Do not use Plaid Transfer to move customer investment funds into a company account.
- Use Persona only if the chosen brokerage model requires company-run KYC, or legal requires a second check.
- Use Alloy only if the company must run AML or KYC itself.
- Evaluate Stripe for subscription billing only, after approval. Do not use Stripe Treasury to hold customer investment funds.
- Evaluate AWS or an alternative for cloud, with no paid production financial deployment until approval.
- Keep Mercury and QuickBooks Online for company operating funds and books, separate from customer brokerage records.
- Evaluate internal reconciliation first. Modern Treasury may later help with company operating payments.

## Consequences

- Documentation and the simulated MVP can proceed with mocks.
- No vendor account, paid plan, or commercial agreement is authorized by this ADR.
- Unpublished prices stay unknown: Plaid unit rates, Alloy pricing, Persona Startup Program amounts, and Modern Treasury dollar pricing.

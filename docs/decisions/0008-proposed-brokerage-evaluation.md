# ADR 0008: Brokerage provider evaluation

- Status: Proposed
- Date: 2026-12-24

## Context

The approved direction prefers Alpaca Broker API for evaluation and also names DriveWealth, Interactive Brokers, Apex Fintech Solutions, and Tradier. Official research dated 2026-12-24 compared those providers from official pages. See [../providers/brokerage-comparison.md](../providers/brokerage-comparison.md).

## Proposal

Evaluate Alpaca Broker API first. Keep Apex Direct as the closest published alternative for an unregistered fintech that wants to lean on a partner FINRA registration. Select a provider only after Chris's approval and a commercial and legal review.

Use fully disclosed individual customer accounts. Do not use omnibus, OmniSub, bulk, or cashless models that put customer cash or books on the company.

## Not decided

- Winning provider
- Whether Alpaca will currently accept this unregistered startup; 2023 sales material is not a current eligibility guarantee
- Account type details, including whether cash or IRA accounts are available at go-live
- Options permissions, which remain later in the product plan
- Whether the broker or a separate vendor performs KYC and AML
- Partner commercial price, setup cost, and clearing-deposit amount, which are not published for Alpaca, DriveWealth platform, Apex, or Tradier partner

## Consequences

- The brokerage adapter is built against the provider-independent interface and a mock implementation.
- Live brokerage remains gated even after a recommendation.
- No sandbox account is opened by this ADR.

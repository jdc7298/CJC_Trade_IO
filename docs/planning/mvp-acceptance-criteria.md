# MVP acceptance criteria

The foundational MVP is a simulated product. It is accepted only if live brokerage, real deposits, and live execution remain impossible through the product.

## Documentation

- Architecture, PRD, ADRs, schema, API, security, and planning documents exist and match the approved direction.
- Historical previous-organization practice is labeled as not this company's model.
- Provider facts are cited from official research, and unpublished prices stay unknown.

## Foundation

- A customer can register, sign in, and enroll MFA before sensitive actions.
- Roles distinguish customer and staff.
- A customer cannot read another customer's records.
- Live feature flags are off and visible to the API.

## Simulated account

- A customer can open a paper account labeled simulated.
- Simulated deposits and withdrawals post to a balanced ledger.
- Balances, activity, and P&L are labeled simulated.
- No path credits paper results to a live account.

## Participation

- A customer can review a paper-eligible strategy, allocate simulated capital, set risk, opt in, or stay out.
- No opt-in means that customer's simulated capital is unused for that session.
- Cancel works before the configured cutoff. The cutoff value itself may still be a placeholder if Chris has not approved policy numbers; the placeholder must be disclosed in the UI as configuration, not as a promised trading rule from the previous organization.

## Trading and risk

- Manual paper orders require customer authorization.
- Deterministic validation rejects invalid or duplicate orders.
- Exposure and daily-loss limits work.
- Kill switch blocks new paper risk-taking actions.

## Intelligence

- Assistant answers use recorded or mock data.
- Fabricated prices or balances are not shown as facts.
- Model output cannot submit orders or move simulated funds.

## Reconciliation and audit

- Paper reconciliation runs and records breaks.
- Sensitive actions write audit events.

## Staff

- Authorized staff can see participation, paper activity, reconciliation, and audit.
- Staff cannot take unrestricted fund or live-execution actions.

## Explicitly out of MVP acceptance

- Real KYC production onboarding
- Real bank linking, deposits, or withdrawals
- Live orders
- Paid subscriptions
- Mobile store release
- Options, crypto, futures, forex, international equities
- Any profit target

## Sign-off

MVP acceptance needs the criteria above and Chris's review of open questions that affect customer-facing policy, especially allocation limits and cutoff behavior.

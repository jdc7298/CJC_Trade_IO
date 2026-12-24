# Business model and revenue

## Model

The company sells software, intelligence, education, and tools. It does not earn money by holding customer investment funds, taking a share of trading profits, charging to release withdrawals, or paying recruiters from deposits.

Customers who later trade do so in individual brokerage accounts at a regulated institution. Brokerage economics, if any, depend on a future commercial agreement and legal review. Official brokerage research dated 2026-12-24 found partner commercial prices mostly unpublished. This document does not assume payment for order flow, rebates, or transaction compensation.

## Fund separation

Three categories stay separate:

| Category | Owner | Where it sits | Company use |
|---|---|---|---|
| Customer investment funds | Customer | Customer's brokerage account at the regulated institution | None. The company does not hold, pool, or custody these funds. |
| Subscription and product revenue | Company | Company operating accounts, after billing is approved | Operating the business |
| Company operating funds | Company | Company operating bank, after an operating bank is approved | Payroll, vendors, infrastructure |

Simulated balances used in paper trading are not customer investment funds and must be labeled as simulated.

## Allowed revenue (approved categories)

Revenue may come from:

- Subscriptions
- Premium intelligence
- Scanners
- Research tools
- Education
- Strategy tools
- Backtesting
- Analytics
- Dashboards
- Enterprise licensing
- White-label
- APIs
- Institutional research

Pricing, packaging, and which of these ship in the first commercial release are **unresolved** and need Chris's approval. No prices are set in this document.

## Revenue that is not allowed without qualified legal review

- Profit-sharing
- Performance fees
- Withdrawal fees
- Transaction compensation

Until that review exists, the product must not implement these charges.

## Community, invites, and referrals

Community, education, and invites are allowed.

Participation and referrals never affect trading access, funds, withdrawals, or proceeds.

There is no multilevel recruitment compensation.

A later referral program, if any, is funded from subscription revenue and needs legal review. Referral pay must not come from deposits, pooled funds, or trading results without regulatory approval.

A team or invite page, if built, is a non-paid social feature unless a paid program is separately approved.

## Billing

Stripe is the billing provider to evaluate, subject to Chris's approval. Stripe must not be purchased or enabled for live charges as part of this documentation work. Official research dated 2026-12-24 cites published Stripe pricing, including 2.9% + $0.30 for domestic cards and 0.7% of subscription volume for Billing. Whether Stripe will accept this company is not published as a guarantee. Stripe is for subscription revenue, not customer investment deposits.

Subscription billing is company revenue. It is not a path for customer investment deposits.

## What customers pay for versus what they authorize

- A subscription pays for product access.
- An allocation or daily opt-in authorizes use of funds inside the customer's own brokerage account, or inside a simulated account while live trading is gated.
- Opt-in does not purchase a promised return.
- Failure to subscribe, invite, or recruit must not lock customer funds.

## Open commercial decisions

See [../planning/open-questions.md](../planning/open-questions.md). The items that most affect the business model are legal entity name, subscription packaging, whether any brokerage revenue share is lawful and desired, billing provider approval, and the timing of any referral program.

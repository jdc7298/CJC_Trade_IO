# Financial infrastructure comparison

Status: **cited from official research dated 2026-12-24**. This is not a purchase. No accounts were created and no paid plans were started.

Source research: financial infrastructure comparison dated 2026-12-24, using official provider pages only. Unpublished facts remain **not published**. Brokerage and market-data facts are in [brokerage-comparison.md](brokerage-comparison.md) and [market-data-comparison.md](market-data-comparison.md).

Company operating funds, subscription revenue, and customer investment funds stay separate. The company does not custody customer investment funds.

## Evaluation order, not a purchase

These are evaluation notes from the cited research. They do not select a vendor or authorize an account.

- Prefer broker-provided KYC, ACH, statements, confirms, and tax documents when the selected brokerage model includes them. Do not stand up a second KYC vendor, ACH processor, or statement generator for the same brokerage accounts unless legal or the broker requires it.
- Plaid can still be needed as the bank-link UI when the broker moves the money. Alpaca and DriveWealth document Plaid processor tokens as the bank-link path.
- Persona waits unless the chosen brokerage model requires the company to run KYC, or legal requires a second check.
- Alloy waits unless the company must run AML or KYC itself.
- Stripe is for subscription revenue only, after approval. Stripe Treasury must not hold customer investment funds. Stripe Identity is not a documented replacement for brokerage CIP.
- Mercury and QuickBooks Online are company-operations tools. They are not custody or brokerage ledgers.
- Internal reconciliation against brokerage records is enough to evaluate first. Modern Treasury may later help reconcile company operating payments. It must not hold or move customer investment funds.
- PostgreSQL remains the first simulated-ledger evaluation. TigerBeetle is a candidate ledger, not a bank, broker, or custodian.
- Supabase can hold app data, simulated accounts, and audit records. It is not the system of record for live customer cash or securities.

## What a brokerage partner typically already includes

These published capabilities apply to live brokerage accounts after a commercial agreement. They do not replace the company’s own app auth, audit, or reconciliation of displayed balances to brokerage records.

| Function | Alpaca Broker API | DriveWealth | Apex / Apex Direct | Tradier Advisor API | Interactive Brokers |
|---|---|---|---|---|---|
| KYC / CIP | Trading/Investing App and RIA: Alpaca runs KYC and account approval. Fully disclosed broker-dealer: partner does KYC and sends CIP ([Customer Account Opening](https://docs.alpaca.markets/us/docs/account-opening)) | DriveWealth does KYC, relies on client KYC after review, or secondary KYC ([Customer verification](https://developer.drivewealth.com/apis/docs/customer-verification)) | Identity verification and KYC on new accounts. Broker-dealer clients may use their own identity verification; Apex still monitors introduced customers ([Account Opening and Funding](https://apexfintechsolutions.com/products/account-opening-funding/)) | Advisor API submits applications for registered RIAs. Partner-app KYC details: not published | Account Management API for registered advisors and introducing brokers. Unregistered-startup KYC path: not published |
| ACH / bank link | Plaid processor tokens; first-party name match required ([ACH Funding](https://docs.alpaca.markets/us/docs/ach-funding)) | ACH pull using Plaid processor tokens ([Using Plaid](https://developer.drivewealth.com/apis/docs/using-plaid)) | U.S. ACH. Optional Plaid integration described for ACATS linking | Advisor API: ACH profiles, deposits, withdrawals. Tradier is not on the Plaid Auth partner table fetched | Funding via Account Management API by request. Plaid partner listing: not published on the table fetched |
| Statements, confirms, tax docs | Alpaca generates them; partner typically delivers via Documents API ([Statements and Confirms](https://docs.alpaca.markets/us/docs/statements-and-confirms)) | Confirms T+1; month-end statements; tax documents via API. Partner must make them available in the app | Apex Direct includes confirmations, statements, cost basis, and tax reporting | Advisor API: statements, confirmations, and tax documents | Reporting is part of introducing-broker services. Partner-app document delivery: not published |
| Custody / clearing / settlement | Alpaca Securities LLC, self-clearing FINRA/SIPC | DriveWealth, LLC, FINRA/SIPC | Apex Clearing Corporation, FINRA/SIPC. Apex Direct holds investor assets separate from the partner | Tradier Brokerage; carried and cleared by Apex Clearing Corp | Interactive Brokers LLC, SIPC |

## Provider notes

### Plaid

Bank-account linking and verification. Auth retrieves account and routing numbers and must be used with a payment processor or partner to move money ([Plaid Auth](https://plaid.com/docs/auth/)). Processor tokens send bank details to a named partner without the app storing account numbers. Processor values include `alpaca`, `drivewealth`, and `apex_clearing` ([Processor tokens](https://plaid.com/docs/api/processors/)).

Plaid Identity Verification is a Plaid product, not a substitute for the broker’s CIP unless the broker accepts it.

Published pricing: Pay as You Go is $0/month, no monthly minimum. Production usage is billed. Sandbox is always free. Per-product unit rates: **not published** on the pricing page ([Plaid pricing](https://plaid.com/pricing/)). Plaid Transfer, which can move money, is Custom-plan only. Customer investment deposits should use brokerage ACH, not Plaid Transfer into a company account.

### Persona

Identity verification platform. Essential plan: starting at $250/month, minimum contract term of 12 months. Eligible SMBs, venture-backed startups, and developers can apply to the Startup Program. Startup Program allotment amounts: **not published** ([Persona pricing](https://withpersona.com/pricing)). Sandbox does not perform real verifications. Production requires contacting Persona ([Persona environments](https://docs.withpersona.com/environments)).

### Alloy

Identity, KYC/KYB, AML, watchlist screening, transaction monitoring, and orchestration ([Alloy](https://www.alloy.com/)). Sandbox makes no live vendor calls and does not incur additional charges. Production can incur charges ([Alloy Sandbox vs Production](https://developer.alloy.com/public/docs/sandbox-vs-production)). Published pricing: **not published**. `https://www.alloy.com/pricing` returned 404 on 2026-12-24.

### Stripe

Subscription billing for company revenue. Domestic cards: 2.9% + $0.30 per successful transaction. Billing subscriptions: 0.7% of subscription volume, payments pricing applies separately. ACH Direct Debit: 0.8%, $5.00 cap. Identity: $1.50 per verification; ID number lookup $0.50. Financial Connections instant verification: $1.50. No setup fees ([Stripe pricing](https://stripe.com/pricing)). Identity marketing page: first 50 verifications free ([Stripe Identity](https://stripe.com/identity)). Sandbox does not process card payments or Identity checks.

Stripe is for subscription revenue, not customer investment deposits.

### Mercury

Operating bank for company funds. Mercury is a fintech, not an FDIC-insured bank. Banking services through Choice Financial Group and Column N.A., Members FDIC. Pricing page: banking and essential tools $0/mo; Plus $29.90/mo; Pro $299/mo. ACH and domestic wires $0 ([Mercury pricing](https://mercury.com/pricing)). FAQ on the same page says paid plans start at $35/month. Record both published figures; they conflict.

Eligibility: U.S. or U.S. territory formation, EIN, and identity documents ([Mercury FAQ](https://mercury.com/faq)). Whether Mercury will approve a pre-revenue fintech: **not published** as a yes.

### QuickBooks Online

Company books only. Free: $0/mo. Simple Start $38/mo ($19/mo promotional for 3 months). Essentials $85/mo. Plus $140/mo. Advanced $340/mo ([QuickBooks Online pricing](https://quickbooks.intuit.com/pricing/)). QuickBooks must not mix customer investment funds into company books.

### Modern Treasury

Payments API, ledger, KYB/KYC, and compliance. Exact dollar prices: **not published** ([Modern Treasury pricing](https://www.moderntreasury.com/pricing)). Do not use Modern Treasury to hold or move customer investment funds.

### TigerBeetle

Financial transactions database. Apache 2.0. Production-ready on Linux. Latest release listed 0.17.9 on 2026-07-06 ([TigerBeetle](https://www.tigerbeetle.com/)). Not a bank, broker, or custodian.

### Supabase

Hosted PostgreSQL. Free: $0/month, 2 active projects, 500 MB database, 50,000 MAU, paused after 1 week of inactivity. Pro: from $25/month. Team: from $599/month. Enterprise: custom ([Supabase pricing](https://supabase.com/pricing)). Platform source license: Apache 2.0.

## What can wait until live brokerage

Simulation can proceed without live vendor contracts, subject to Chris’s approval before any account or paid plan: simulated KYC, ACH, deposits, withdrawals, statements, and tax documents; internal or PostgreSQL ledger; mock or licensed development market data; app auth, roles, audit, and paper trading.

These can wait until live brokerage, after legal review and Chris’s approval: production Plaid if the broker requires Plaid Link; Persona production unless the company must run KYC; Alloy production unless the company must run AML; live brokerage ACH and document delivery; Modern Treasury unless a later operating-payments need appears; TigerBeetle production if PostgreSQL is sufficient; Stripe live billing; Mercury and QuickBooks until operating banking and books are needed; Supabase paid tiers until Free-tier limits are actually needed.

These design constraints apply even in simulation: separate company operating funds from customer investment funds; reconcile displayed balances to the source of record; label simulated balances; do not custody customer funds in Stripe, Mercury, Modern Treasury, Plaid Transfer, or the company database.

## Stack licensing constraints

This section does not select the final stack.

| Component | Published license | Constraint |
|---|---|---|
| Next.js | MIT | Keep copyright notice |
| Expo SDK | MIT | EAS is a separate paid product: Free $0, Starter $19/mo + usage, Production $199/mo + usage ([Expo pricing](https://expo.dev/pricing)) |
| FastAPI | MIT | Keep notice |
| QuantConnect LEAN | Apache 2.0; commercial use of the engine is published as allowed | LEAN data is not a free substitute for a licensed market-data feed. QuantConnect US Equity downloads: Security Master $600/year; daily bulk $2,136/year; minute bulk $11,760/year ([US Equity data](https://www.quantconnect.com/docs/v2/lean-cli/datasets/quantconnect/us-equity)) |
| TradingView Lightweight Charts | Apache 2.0 | Attribution notice and a link to https://www.tradingview.com on a public page. Charts still need licensed market data |
| Sentry | Web app FSL-1.1-Apache-2.0; SDKs MIT | Internal use allowed. Do not ship a competing error-tracking product. SaaS: Developer free; Team $29/mo; Business $89/mo ([Sentry pricing](https://sentry.io/pricing/)) |

## Facts not verified

- Plaid per-product unit rates
- Alloy commercial pricing
- Persona Startup Program free-service amounts
- Modern Treasury dollar pricing
- Mercury Plus price conflict: $29.90 on cards versus $35 in the FAQ
- Whether a new unregistered startup will be approved by Mercury, Stripe, Plaid Production, Persona, or Alloy
- Tradier partner-app KYC and statement APIs outside the Advisor/RIA path
- IBKR document-delivery APIs for an unregistered fintech app
- QuantConnect cloud subscription prices
- Vercel, AWS, Redis, GitHub, and Docker commercial terms, which were outside the assigned provider list

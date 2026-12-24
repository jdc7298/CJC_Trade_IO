# Brokerage provider comparison

Status: **cited from official research dated 2026-12-24**. This is not a purchase recommendation, not a contract, and not approval to go live.

Source research: brokerage provider comparison dated 2026-12-24, using official provider pages only. If a fact was not on a cited page, that research marked it **not published**. No accounts were opened.

Market-data and broader financial-infrastructure comparisons were still pending when this file was updated. Those topics remain in [market-data-comparison.md](market-data-comparison.md) and [financial-infrastructure-comparison.md](financial-infrastructure-comparison.md).

## Decision state

- **Decided:** brokerage-as-a-service. The company does not hold, pool, or custody customer investment funds. Customers have individual brokerage accounts at a regulated institution.
- **Proposed evaluation order:** evaluate Alpaca Broker API first. Also evaluated: DriveWealth, Interactive Brokers, Apex Fintech Solutions, and Tradier.
- **Not decided:** which provider, if any, the company will contract with.

Live brokerage, real deposits, and live trading stay disabled until Chris approves and legal and regulatory requirements are met.

## Evaluation recommendation (not a purchase)

Evaluate **Alpaca Broker API** first.

Cited reasons from the 2026-12-24 research:

- Broker API is documented for account opening, funding, and trading for end users. In a Trading/Investing App setup, Alpaca owns account approval and runs KYC, while the partner owns the user experience ([Customer Account Opening](https://docs.alpaca.markets/us/docs/account-opening); [Broker API FAQs](https://docs.alpaca.markets/us/docs/broker-api-faq)).
- Sandbox is documented as free, with simulated trades ([Integration Setup](https://docs.alpaca.markets/us/docs/integration-setup-with-alpaca)).
- Fully disclosed customer accounts, ACH via Plaid processor tokens, statements/confirms/tax documents, U.S. stocks and ETFs, and Level 1–3 options are documented ([ACH Funding](https://docs.alpaca.markets/us/docs/ach-funding); [Statements and Confirms](https://docs.alpaca.markets/us/docs/statements-and-confirms); [Options Trading Overview](https://docs.alpaca.markets/us/docs/options-trading-overview); [Broker API marketing page](https://alpaca.markets/broker)).
- Alpaca Securities LLC is described as a self-clearing FINRA/SIPC broker-dealer that custodies customer securities ([Customer Asset Protection](https://alpaca.markets/learn/customer-asset-protection-at-alpaca)).

Main tradeoff: current Broker API partner commercial pricing, setup cost, and clearing-deposit amount are **not published**. Live go-live still requires a business agreement and due diligence. The public retail fee schedule does not automatically apply to partner-established accounts ([Alpaca Brokerage Fee Schedule, revised 2026-12-11](https://files.alpaca.markets/disclosures/library/BrokFeeSched.pdf)).

Eligibility caveat: a 2023 Alpaca sales statement says that in the US, Alpaca can work with unregulated companies ([Who Can Build a Fintech App](https://alpaca.markets/learn/chatting-with-alpaca-who-can-build-a-fintech-app)). Current use-case docs list broker-dealer and RIA models and say to contact sales for other cases ([Use Cases](https://docs.alpaca.markets/us/docs/use-cases)). The 2023 statement is not a current eligibility guarantee.

Apex Direct is the closest published alternative for an unregistered fintech that wants to lean on a partner’s FINRA registration. Apex platform pricing and clearing deposit are **not published**. The Apex Direct page lists equities, fixed income, ETFs, and mutual funds rather than options ([Apex Direct](https://apexfintechsolutions.com/products/wealth-management/apex-direct-brokerage-as-a-service-with-cloud-native-tech/)).

## Comparison table

| Topic | Alpaca Broker API | DriveWealth | Interactive Brokers | Apex Fintech Solutions | Tradier |
| --- | --- | --- | --- | --- | --- |
| Commercial offering | Broker API for end-user brokerage apps; Connect/OAuth is a different product for existing Alpaca accounts | B2B brokerage-as-a-service API | Introducing-broker / advisor clearing and custody | AscendOS clearing, custody, trading; Apex Direct BaaS | Brokerage API; Advisor API for RIAs; Partner program |
| Startup eligibility | Sandbox self-serve. Live requires business onboarding. Current eligibility for a new unregistered US startup: confirm with sales | Production often requires regulator approval. Open self-serve production path: not published | Published introducing-broker and Account Management paths are for regulated firms | Markets to startups. Sandbox before contract. Live commercial terms: not published | Personal API is personal-use only. Distributed apps need Partner status. Partner commercial pricing: not published |
| Account structure that fits this company | Fully disclosed individual accounts. OmniSub and omnibus are a poor fit | Individual funding model fits. Bulk, cashless, and omnibus put cash or books on the client | Fully disclosed fits a regulated broker. Omnibus puts accounting on the company | Individual accounts among 30+ types | Customer Tradier Brokerage accounts |
| Custody | Alpaca Securities LLC, FINRA, SIPC | DriveWealth, LLC, FINRA and SIPC | Interactive Brokers LLC, SIPC | Apex Clearing Corporation, FINRA and SIPC | Tradier Brokerage; carried and cleared by Apex Clearing Corp |
| Stocks and ETFs | Yes | Yes | Yes | Yes | Yes |
| Options | Level 1–3 US equity options documented | Currently Level 2 on individual fully disclosed accounts | Yes | Apex options fact sheet exists; Apex Direct page does not list options | Yes, including multileg |
| Published partner price | Not published | Platform price not published. Outbound ACH $0.25 published | Broker minimums published, with conflicting month counts | Not published | Partner commercial price not published. Retail plans published |

## Fit notes for this company

Poor fits unless the company later becomes a regulated holder of customer cash or a registered broker:

- Alpaca OmniSub / omnibus
- DriveWealth bulk, cashless, omnibus
- IBKR omnibus
- Tradier Advisor API, published for registered RIAs
- Tradier personal Brokerage API, personal use only without Partner status
- IBKR introducing broker / Account Management API, published for regulated brokerage companies, registered advisors, and introducing brokers

DriveWealth production often requires regulator approval in the region. Do not assume a new unregistered US startup can obtain production access.

## What the partner may already include

For Alpaca Broker API, official docs describe KYC in the trading-app model, ACH funding, statements, confirms, and tax documents. Fully disclosed partners must still maintain CIP/KYC/AML, and Alpaca due-diligences that program ([Use Cases](https://docs.alpaca.markets/us/docs/use-cases)). Exact duplication versus Persona, Alloy, or a separate Plaid integration is not fully decided. Plaid processor tokens are documented for Alpaca ACH.

DriveWealth documents KYC modes, ACH and wire funding, Plaid processor tokens, and official documents. DriveWealth uses 15-minute delayed market data for position display and does not redistribute market data ([Options](https://developer.drivewealth.com/apis/docs/options)).

Apex documents KYC/AML, OFAC, identity verification, ACH/wire funding, confirms, statements, cost basis, and tax reporting on the cited product pages.

These inclusions are evaluation facts. They do not authorize a live integration.

## Published prices that exist

See [../operations/cost-estimates.md](../operations/cost-estimates.md). Partner commercial prices that are not published remain unknown.

## What this comparison does not decide

- No provider is selected for purchase or contract.
- Sandbox use, if later desired, still needs Chris's approval before any account is opened.
- Options support is recorded for later. Initial markets remain U.S. stocks and ETFs in simulation.

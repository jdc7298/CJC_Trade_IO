# Market data provider comparison

Status: **cited from official research dated 2026-12-24**. This is not a purchase. No paid plans were started and no accounts were created.

Source research: market data provider comparison dated 2026-12-24, using official provider pages only. Unpublished facts remain **not published**.

Unlicensed scraped data is not an acceptable source. Individual or personal-use plans are not a license to display data to customers.

## Decision state

- **Decided:** initial markets are U.S. stocks and ETFs for research and simulated trading. AI must never fabricate market data.
- **Decided:** market data sits behind a provider-independent interface.
- **Proposed:** evaluate Massive and other licensed providers.
- **Not decided:** which feed or feeds the company will license. No purchase is authorized.

## Evaluation note (not a purchase)

Massive is a reasonable first licensed evaluation for U.S. stocks and ETFs because commercial display pricing is published. It is not approved for purchase.

Massive states it is the same platform as Polygon.io under a new name; Polygon endpoints continue to work ([Massive Stocks](https://massive.com/stocks)).

Individual Massive plans are licensed for personal and non-professional use. Brokerage, redistribution, customer-facing display, or 200+ users require a Business plan ([Massive Stocks](https://massive.com/stocks)).

## Licensing constraints for architecture

1. Separate internal research data from customer-display data. A personal or internal license does not cover the customer app.
2. Customer-facing quotes, charts, scanners, and news need a commercial/display or redistribution license, and possibly exchange approvals.
3. Broker-provided quotes are generally for trading in that broker’s accounts, not for a standalone research product. Tradier states this explicitly. DriveWealth says it does not redistribute market data.
4. Simulated and delayed data must be labeled. Do not present delayed or IEX-only prints as consolidated real-time SIP.
5. Do not scrape unlicensed websites or unofficial endpoints.
6. Paper trading can use simulated fills without a live tape. Research and scanners that show real prices need a licensed source.
7. Options data (OPRA) is a later license, separate from stocks/ETFs.

## Development without a paid contract

Published free or included options still require accepting the provider’s license. This company has not signed up.

| Source | Published free or included use | Limit for this company |
|---|---|---|
| Mock data | Internal fixtures | Label as mock |
| Massive Stocks Basic | Free, end-of-day, 5 requests/minute ([Massive Stocks](https://massive.com/stocks)) | Personal/non-professional. Not for customer-facing display |
| Alpaca Market Data Basic | Free for Trading API paper/live: real-time IEX only ([About Market Data API](https://docs.alpaca.markets/us/docs/about-market-data-api)) | Tied to Alpaca accounts. Not a standalone commercial display license |
| Twelve Data Basic | $0 individual plan ([Twelve Data individual pricing](https://twelvedata.com/pricing)) | Not licensed for commercial use |
| Tiingo Starter | $0, internal/personal use ([Tiingo pricing](https://www.tiingo.com/about/pricing)) | Internal research only |
| Alpha Vantage free | 25 requests/day ([Alpha Vantage Premium](https://www.alphavantage.co/premium/)) | Personal, non-commercial unless a written commercial agreement exists |
| Broker sandbox quotes | Simulated/paper behavior | Label simulated prices clearly |

IEX Cloud is not listed as a current option. Do not use unofficial Yahoo/Google endpoints or redistributed broker data outside the broker’s terms.

Customer-facing charts, scanners, and research need a commercial/display license. Creating vendor accounts still needs Chris's approval.

## Other licensed providers evaluated

| Provider | Commercial / display note | Published price highlights |
|---|---|---|
| Alpaca Market Data | Broker API display/redistribution rights for end customers: not published on the current Market Data API page | Trading API Algo Trader Plus $99/month. Broker API StandardPlus plans $500 / $1,000 / $2,000 per month. Options indicative feed extra $1,000/mo on the lower two Broker plans ([About Market Data API](https://docs.alpaca.markets/us/docs/about-market-data-api)) |
| Databento | External display requires Plus or Unlimited and venue licensing | Standard $199/month personal-use oriented; Plus $1,500/month plus license fees; Unlimited $4,000/month plus license fees ([Databento pricing](https://databento.com/pricing)) |
| Intrinio | Startup includes commercial use and display rights | Startup $333/mo to start, then $666, then $999/mo; Business $1,099/mo ([Intrinio pricing](https://intrinio.com/pricing)) |
| Tiingo | Self-serve plans are internal use only. Redistribution is separate | Base Equities Redistribution $250/month startups, $500/month enterprise ([Tiingo changelog](https://www.tiingo.com/documentation/general/changelog)) |
| Twelve Data | Business plans for showing data to customers, subject to exchange licensing | Venture from $149/month; US Equities external distribution add-on from $2,400/year ([Twelve Data business pricing](https://twelvedata.com/pricing-business)) |
| Alpha Vantage | Commercial price not published | Premium monthly plans published; commercial users must contact sales |
| Tradier | Not a market-data vendor for a standalone product | Data included with a Tradier brokerage account; cannot be redistributed outside active Tradier accounts |
| DriveWealth | Does not redistribute market data | 15-minute delayed data for position display |

## Product rules that do not depend on the vendor

- Charts, scanners, P&L, and AI explanations use recorded provider data or clearly labeled mock data.
- Mock data is labeled as mock. Delayed data is labeled as delayed when that is what the license provides.
- Missing data is shown as unavailable. The system does not invent a last price.
- News and social content are untrusted and are not treated as official market data.

## Facts still unverified

- Massive Stocks Business base price was confirmed on Massive compare pages dated November 2026, not on a fully rendered `/pricing` HTML capture.
- Alpaca Broker API market-data display/redistribution rights for end customers.
- Whether any free tier may be used by this company before Chris approves creating accounts.

Published prices are collected in [../operations/cost-estimates.md](../operations/cost-estimates.md).

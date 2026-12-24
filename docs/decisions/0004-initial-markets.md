# ADR 0004: Initial markets are U.S. stocks and ETFs

- Status: Decided
- Date: 2026-12-24

## Context

The approved direction sets initial markets and a later expansion path.

## Decision

Initial markets are U.S. stocks and ETFs for research and simulated trading. Options analytics and simulated options follow after the foundation is validated. Crypto, futures, forex, and international equities are later.

The architecture allows more asset classes without implementing them now.

## Consequences

- Instrument schema includes later asset-class values that stay unused.
- Options, crypto, futures, forex, and international equities are out of the first simulated MVP.
- Market-data licensing must cover the initial U.S. equity and ETF use. Official research dated 2026-12-24 is cited; no vendor is selected. Personal plans do not authorize customer-facing display.

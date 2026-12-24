"""Initial U.S. stock and ETF sample universe. Names are labels, not live listings."""

SAMPLE_UNIVERSE: list[dict[str, str]] = [
    {"symbol": "SPY", "name": "SPDR S&P 500 ETF Trust (sample)", "asset_class": "us_etf"},
    {"symbol": "QQQ", "name": "Invesco QQQ Trust (sample)", "asset_class": "us_etf"},
    {"symbol": "IWM", "name": "iShares Russell 2000 ETF (sample)", "asset_class": "us_etf"},
    {"symbol": "DIA", "name": "SPDR Dow Jones Industrial Average ETF (sample)", "asset_class": "us_etf"},
    {"symbol": "AAPL", "name": "Apple Inc. (sample)", "asset_class": "us_equity"},
    {"symbol": "MSFT", "name": "Microsoft Corporation (sample)", "asset_class": "us_equity"},
    {"symbol": "NVDA", "name": "NVIDIA Corporation (sample)", "asset_class": "us_equity"},
    {"symbol": "AMZN", "name": "Amazon.com, Inc. (sample)", "asset_class": "us_equity"},
    {"symbol": "GOOGL", "name": "Alphabet Inc. (sample)", "asset_class": "us_equity"},
    {"symbol": "JPM", "name": "JPMorgan Chase & Co. (sample)", "asset_class": "us_equity"},
]

ALLOWED_ASSET_CLASSES = frozenset({"us_equity", "us_etf"})

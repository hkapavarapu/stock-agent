from __future__ import annotations

from datetime import date

import pandas as pd

from stock_agent.config import cfg
from stock_agent.utils.cache import load_pickle, save_pickle
from stock_agent.utils.logging import get_logger

log = get_logger("universe")

# Fallback list: top 100 US stocks by market cap (used when Wikipedia is unavailable)
_FALLBACK_STOCKS = [
    "AAPL", "MSFT", "NVDA", "AMZN", "META", "GOOGL", "GOOG", "BRK-B", "LLY", "AVGO",
    "JPM", "TSLA", "UNH", "XOM", "V", "MA", "PG", "JNJ", "HD", "COST",
    "ABBV", "WMT", "MRK", "BAC", "CVX", "CRM", "NFLX", "AMD", "PEP", "KO",
    "TMO", "LIN", "ACN", "ORCL", "CSCO", "ADBE", "MCD", "ABT", "DHR", "TXN",
    "PM", "QCOM", "ISRG", "GE", "WFC", "CAT", "IBM", "AMGN", "NEE", "SPGI",
    "HON", "UNP", "PFE", "INTU", "RTX", "BKNG", "LOW", "T", "MS", "AXP",
    "GS", "CMCSA", "MDT", "AMAT", "BLK", "VRTX", "ELV", "SYK", "C", "REGN",
    "NOW", "ADI", "UBER", "BSX", "CI", "PLD", "KLAC", "DE", "MO", "MMC",
    "SO", "DUK", "ZTS", "ITW", "PANW", "SCHW", "TJX", "MDLZ", "CME", "AON",
    "PGR", "LRCX", "SNPS", "CDNS", "MCO", "MAR", "EMR", "ECL", "HCA", "GD",
]

# Sector ETF mapping: ticker -> sector label
SECTOR_ETF_MAP = {
    "XLK": "Technology",
    "XLF": "Financials",
    "XLE": "Energy",
    "XLV": "Health Care",
    "XLI": "Industrials",
    "XLY": "Consumer Discretionary",
    "XLP": "Consumer Staples",
    "XLU": "Utilities",
    "XLB": "Materials",
    "XLRE": "Real Estate",
    "XLC": "Communication Services",
}

# Map GICS sector names to sector ETF tickers
SECTOR_NAME_TO_ETF = {v: k for k, v in SECTOR_ETF_MAP.items()}


def _fetch_sp500() -> list[str]:
    cached = load_pickle("sp500_tickers", ttl_days=cfg.cache.universe_ttl_days)
    if cached:
        log.debug("SP500 tickers from cache")
        return cached
    log.info("Fetching S&P 500 tickers from Wikipedia")
    try:
        tables = pd.read_html(
            "https://en.wikipedia.org/wiki/List_of_S%26P_500_companies",
            attrs={"id": "constituents"},
        )
        tickers = tables[0]["Symbol"].tolist()
        # Clean up BRK.B → BRK-B style
        tickers = [t.replace(".", "-") for t in tickers]
        save_pickle("sp500_tickers", tickers)
        log.info(f"Fetched {len(tickers)} S&P 500 tickers")
        return tickers
    except Exception as e:
        log.warning(f"Failed to fetch S&P 500: {e} — using fallback list of {len(_FALLBACK_STOCKS)} stocks")
        return _FALLBACK_STOCKS


def _fetch_nasdaq100() -> list[str]:
    cached = load_pickle("nasdaq100_tickers", ttl_days=cfg.cache.universe_ttl_days)
    if cached:
        log.debug("Nasdaq 100 tickers from cache")
        return cached
    log.info("Fetching Nasdaq 100 tickers from Wikipedia")
    try:
        tables = pd.read_html("https://en.wikipedia.org/wiki/Nasdaq-100")
        # Try different table indices — Wikipedia layout changes
        tickers = []
        for tbl in tables:
            if "Ticker" in tbl.columns:
                tickers = tbl["Ticker"].dropna().tolist()
                break
            if "Symbol" in tbl.columns:
                tickers = tbl["Symbol"].dropna().tolist()
                break
        tickers = [t.replace(".", "-") for t in tickers if isinstance(t, str)]
        if tickers:
            save_pickle("nasdaq100_tickers", tickers)
            log.info(f"Fetched {len(tickers)} Nasdaq 100 tickers")
        return tickers
    except Exception as e:
        log.warning(f"Failed to fetch Nasdaq 100: {e}")
        return []


def get_stock_universe() -> list[str]:
    """Return deduplicated list of stock tickers from configured indices."""
    tickers: set[str] = set()
    if cfg.universe.include_sp500:
        tickers.update(_fetch_sp500())
    if cfg.universe.include_nasdaq100:
        tickers.update(_fetch_nasdaq100())
    result = sorted(tickers)
    log.info(f"Stock universe: {len(result)} tickers")
    return result


def get_etf_universe() -> list[str]:
    """Return the configured ETF list."""
    return list(cfg.etf_list)


def get_sector_etf(sector: str) -> str | None:
    """Map a GICS sector name to its sector ETF ticker."""
    return SECTOR_NAME_TO_ETF.get(sector)

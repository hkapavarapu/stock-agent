from __future__ import annotations

import yfinance as yf

from stock_agent.config import cfg
from stock_agent.utils.cache import load_pickle, save_pickle
from stock_agent.utils.logging import get_logger

log = get_logger("data.fundamentals")

_FIELDS = ["shortName", "longName", "sector", "industry", "marketCap", "trailingPE", "forwardPE"]


def fetch_info(ticker: str, use_cache: bool = True) -> dict:
    key = f"info_{ticker}"
    if use_cache:
        cached = load_pickle(key, ttl_days=cfg.cache.fundamentals_ttl_days)
        if cached is not None:
            return cached
    try:
        info = yf.Ticker(ticker).info
        out = {f: info.get(f) for f in _FIELDS}
        out["ticker"] = ticker
        if use_cache:
            save_pickle(key, out)
        return out
    except Exception as e:
        log.warning(f"Fundamentals fetch failed for {ticker}: {e}")
        return {"ticker": ticker}


def get_company_name(ticker: str, info: dict | None = None) -> str:
    if info is None:
        info = fetch_info(ticker)
    return info.get("shortName") or info.get("longName") or ticker


def get_sector(ticker: str, info: dict | None = None) -> str:
    if info is None:
        info = fetch_info(ticker)
    return info.get("sector") or "Unknown"


def fetch_info_batch(tickers: list[str], use_cache: bool = True) -> dict[str, dict]:
    return {t: fetch_info(t, use_cache=use_cache) for t in tickers}

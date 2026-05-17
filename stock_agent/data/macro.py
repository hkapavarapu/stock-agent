from __future__ import annotations

from datetime import date

import pandas as pd

from stock_agent.data.prices import fetch_prices
from stock_agent.utils.logging import get_logger

log = get_logger("data.macro")

_MACRO_TICKERS = {
    "vix": "^VIX",
    "spy": "SPY",
    "uup": "UUP",   # DXY proxy
    "tlt": "TLT",   # 10Y rates proxy
    "qqq": "QQQ",
}

SECTOR_ETFS = ["XLK", "XLF", "XLE", "XLV", "XLI", "XLY", "XLP", "XLU", "XLB", "XLRE", "XLC"]


def _pct_return(df: pd.DataFrame, n: int) -> float | None:
    if df is None or df.empty or len(df) < n + 1:
        return None
    close = df["Close"]
    return float((close.iloc[-1] / close.iloc[-n - 1] - 1) * 100)


def fetch_macro(as_of: date | None = None) -> dict:
    """Fetch macro indicators and return a snapshot dict."""
    if as_of is None:
        as_of = date.today()

    result: dict = {}

    # Core macro
    for name, ticker in _MACRO_TICKERS.items():
        df = fetch_prices(ticker, as_of=as_of, lookback_days=60)
        if df.empty:
            result[name] = None
            result[f"{name}_5d"] = None
            result[f"{name}_20d"] = None
            continue
        result[name] = float(df["Close"].iloc[-1])
        result[f"{name}_5d"] = _pct_return(df, 5)
        result[f"{name}_20d"] = _pct_return(df, 20)

    # VIX last close
    result["vix_last"] = result.get("vix")

    # Sector performance
    sector_returns: dict[str, float | None] = {}
    for etf in SECTOR_ETFS:
        df = fetch_prices(etf, as_of=as_of, lookback_days=60)
        sector_returns[etf] = _pct_return(df, 5)

    result["sector_5d"] = sector_returns

    # Top/bottom sectors
    valid = {k: v for k, v in sector_returns.items() if v is not None}
    sorted_sectors = sorted(valid.items(), key=lambda x: x[1], reverse=True)
    result["top_sectors"] = sorted_sectors[:3]
    result["bottom_sectors"] = sorted_sectors[-3:]

    # Market regime
    vix = result.get("vix_last")
    spy_5d = result.get("spy_5d")
    if vix is not None and spy_5d is not None:
        if vix < 18 and spy_5d > 0:
            result["regime"] = "Risk-On"
        elif vix > 25 or spy_5d < -2:
            result["regime"] = "Risk-Off"
        else:
            result["regime"] = "Neutral"
    else:
        result["regime"] = "Unknown"

    vix_str = f"{result.get('vix_last'):.1f}" if result.get("vix_last") is not None else "N/A"
    spy_str = f"{result.get('spy_5d'):.2f}" if result.get("spy_5d") is not None else "N/A"
    log.info(f"Macro: VIX={vix_str}, SPY 5d={spy_str}%, Regime={result.get('regime')}")
    return result

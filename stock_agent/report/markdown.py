from __future__ import annotations

from pathlib import Path

import pandas as pd
from jinja2 import Environment, FileSystemLoader

from stock_agent.data.fundamentals import get_company_name
from stock_agent.utils.logging import get_logger

log = get_logger("report.markdown")

DISCLAIMER = (
    "> **This report is generated automatically for informational and educational purposes only. "
    "It is not financial advice, not a recommendation, and not a solicitation to buy or sell any security. "
    "Past performance does not predict future results. The signals used here are statistical heuristics "
    "that fail regularly. Markets can and do move against any setup, especially short-term. "
    "You are solely responsible for your own investment decisions. "
    "Consult a licensed financial advisor before acting. "
    "The author and operator of this agent accept no liability for losses incurred from use of this output.**"
)

_TEMPLATES_DIR = Path(__file__).parent / "templates"


def _fmt(val, decimals: int = 2, prefix: str = "") -> str:
    if val is None:
        return "N/A"
    try:
        return f"{prefix}{float(val):.{decimals}f}"
    except Exception:
        return str(val)


def _build_rationale(row: pd.Series) -> str:
    parts = []
    score = row.get("score", 0)
    rsi = row.get("rsi")
    mom5 = row.get("mom_5d_raw")
    macd = row.get("macd_cross", 50)
    breakout = row.get("breakout_52w", 40)
    news = row.get("news_sentiment", 50)

    if mom5 is not None and abs(mom5) >= 1:
        direction = "up" if mom5 > 0 else "down"
        parts.append(f"5-day momentum {direction} {abs(mom5):.1f}%")
    if rsi is not None:
        parts.append(f"RSI at {rsi:.0f}")
    if macd >= 100:
        parts.append("MACD bullish crossover in last 3 sessions")
    elif macd >= 50:
        parts.append("MACD above signal line")
    if breakout >= 90:
        parts.append("trading within 5% of 52-week high")
    elif breakout >= 70:
        parts.append("within 10% of 52-week high")
    if news > 65:
        parts.append("positive news sentiment")
    elif news < 35:
        parts.append("negative news sentiment (caution)")

    if not parts:
        return f"Composite score {score:.1f}/100 across momentum, technical, and sentiment factors."
    return ". ".join(p.capitalize() for p in parts) + f". Composite score {score:.1f}/100."


def _pick_dict(row: pd.Series, fundamentals_map: dict) -> dict:
    ticker = row["ticker"]
    info = fundamentals_map.get(ticker, {})
    return {
        "ticker": ticker,
        "name": get_company_name(ticker, info),
        "sector": info.get("sector") or "ETF",
        "score": _fmt(row.get("score"), 1),
        "last_close": _fmt(row.get("last_close")),
        "entry_low": _fmt(row.get("entry_low")),
        "entry_high": _fmt(row.get("entry_high")),
        "stop": _fmt(row.get("stop")),
        "target": _fmt(row.get("target")),
        "rr": _fmt(row.get("rr")),
        "position_hint": _fmt(row.get("position_hint"), 4),
        "rationale": _build_rationale(row),
        "hold_days": "3–10",
    }


def _watchlist_row(row: pd.Series, fundamentals_map: dict) -> dict:
    ticker = row["ticker"]
    return {
        "ticker": ticker,
        "score": _fmt(row.get("score"), 1),
        "mom_5d_pct": _fmt(row.get("mom_5d_raw"), 2, ""),
        "rsi": _fmt(row.get("rsi"), 0),
        "note": row.get("veto_reason") or "—",
    }


def _build_earnings_table(
    all_picks: list[str],
    earnings_days_map: dict[str, int | None],
) -> str:
    rows = []
    for ticker in all_picks:
        days = earnings_days_map.get(ticker)
        if days is not None and 0 <= days <= 14:
            rows.append(f"| {ticker} | ~{days} calendar days |")
    if not rows:
        return ""
    header = "| Ticker | Days to Earnings |\n|--------|------------------|\n"
    return header + "\n".join(rows)


def _sector_fmt(sectors: list[tuple[str, float | None]]) -> str:
    return ", ".join(f"{etf} ({v:.1f}%)" for etf, v in sectors if v is not None)


def render_markdown(
    date_str: str,
    macro: dict,
    stock_picks_df: pd.DataFrame,
    etf_picks_df: pd.DataFrame,
    watchlist_df: pd.DataFrame,
    fundamentals_map: dict,
    earnings_days_map: dict[str, int | None],
    vetoed_tickers: list[str],
) -> str:
    env = Environment(loader=FileSystemLoader(str(_TEMPLATES_DIR)), trim_blocks=True, lstrip_blocks=True)
    tmpl = env.get_template("daily.md.j2")

    stock_picks = [_pick_dict(row, fundamentals_map) for _, row in stock_picks_df.iterrows()]
    etf_picks = [_pick_dict(row, fundamentals_map) for _, row in etf_picks_df.iterrows()]
    watchlist = [_watchlist_row(row, fundamentals_map) for _, row in watchlist_df.iterrows()]

    all_tickers = (
        [p["ticker"] for p in stock_picks]
        + [p["ticker"] for p in etf_picks]
        + [w["ticker"] for w in watchlist]
    )
    earnings_table = _build_earnings_table(all_tickers, earnings_days_map)

    vix = _fmt(macro.get("vix_last"), 1)
    spy_5d = _fmt(macro.get("spy_5d"), 2)
    qqq_5d = _fmt(macro.get("qqq_5d"), 2)
    tlt_5d = _fmt(macro.get("tlt_5d"), 2)
    uup_5d = _fmt(macro.get("uup_5d"), 2)

    regime = macro.get("regime", "Unknown")
    top_s = _sector_fmt(macro.get("top_sectors", []))
    bot_s = _sector_fmt(macro.get("bottom_sectors", []))

    # One-liner summary
    top_ticker = stock_picks[0]["ticker"] if stock_picks else "—"
    one_liner = (
        f"{regime} environment; top pick is {top_ticker}. "
        f"VIX at {vix}, SPY 5d return {spy_5d}%."
    )

    # Risk notes
    risk_parts = []
    if vetoed_tickers:
        risk_parts.append(f"Vetoed (excluded from picks): {', '.join(vetoed_tickers[:10])}")
    vix_val = macro.get("vix_last")
    if vix_val and vix_val > 25:
        risk_parts.append(f"Elevated volatility (VIX {vix_val:.1f}) — reduce position sizes.")
    if not risk_parts:
        risk_parts.append("No unusual risk flags detected.")
    risk_notes = "\n".join(f"- {r}" for r in risk_parts)

    return tmpl.render(
        date=date_str,
        regime=regime,
        vix=vix,
        spy_5d=spy_5d,
        qqq_5d=qqq_5d,
        tlt_5d=tlt_5d,
        uup_5d=uup_5d,
        one_liner=one_liner,
        top_sectors=top_s,
        bottom_sectors=bot_s,
        stock_picks=stock_picks,
        etf_picks=etf_picks,
        watchlist=watchlist,
        earnings_table=earnings_table,
        risk_notes=risk_notes,
        disclaimer=DISCLAIMER,
    )

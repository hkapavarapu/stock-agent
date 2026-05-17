from __future__ import annotations

from datetime import date
from typing import Any

import pandas as pd

from stock_agent.config import cfg
from stock_agent.signals.breakout import compute_breakout_52w, gap_down_check
from stock_agent.signals.flow import compute_volume_surge
from stock_agent.signals.momentum import (
    build_momentum_signals,
    compute_sector_strength,
    percentile_rank,
    rank_momentum_signals,
)
from stock_agent.signals.risk import compute_atr, compute_atr_pct, compute_realized_vol
from stock_agent.signals.sentiment import compute_news_sentiment
from stock_agent.signals.technical import compute_macd_score, compute_rsi, compute_earnings_flag, score_rsi
from stock_agent.universe import get_sector_etf
from stock_agent.utils.logging import get_logger

log = get_logger("scoring")

W = cfg.weights


def _composite(signals: dict[str, float]) -> float:
    return (
        W.mom_5d * signals.get("mom_5d", 50)
        + W.mom_20d * signals.get("mom_20d", 50)
        + W.rs_spy * signals.get("rs_spy", 50)
        + W.rsi_14 * signals.get("rsi_14", 50)
        + W.macd_cross * signals.get("macd_cross", 50)
        + W.vol_surge * signals.get("vol_surge", 30)
        + W.breakout_52w * signals.get("breakout_52w", 40)
        + W.news_sentiment * signals.get("news_sentiment", 50)
        + W.earnings_flag * signals.get("earnings_flag", 50)
        + W.sector_strength * signals.get("sector_strength", 50)
    )


def build_scores(
    tickers: list[str],
    prices_map: dict[str, pd.DataFrame],
    spy_df: pd.DataFrame,
    headlines_map: dict[str, list[dict]],
    sector_etf_20d_returns: dict[str, float | None],
    fundamentals_map: dict[str, dict],
    earnings_days_map: dict[str, int | None],
    as_of: date | None = None,
) -> pd.DataFrame:
    """
    Compute composite score for each ticker.
    Returns DataFrame sorted by score descending.
    """
    if as_of is None:
        as_of = date.today()

    # Cross-sectional momentum signals
    mom_raw = build_momentum_signals(prices_map, spy_df)
    mom_ranked = rank_momentum_signals(mom_raw)

    # Sector 20d returns for cross-sectional ranking
    all_sector_returns = sector_etf_20d_returns

    rows: list[dict[str, Any]] = []
    for ticker in tickers:
        df = prices_map.get(ticker, pd.DataFrame())

        # Per-ticker signals
        rsi_val = compute_rsi(df)
        rsi_score = score_rsi(rsi_val)
        macd_score = compute_macd_score(df)
        vol_surge = compute_volume_surge(df)
        breakout = compute_breakout_52w(df)

        headlines = headlines_map.get(ticker, [])
        news_sent = compute_news_sentiment(headlines)

        days_to_earn = earnings_days_map.get(ticker)
        earn_flag = compute_earnings_flag(days_to_earn)

        sector = fundamentals_map.get(ticker, {}).get("sector")
        sector_etf = get_sector_etf(sector) if sector else None
        sect_strength = compute_sector_strength(sector_etf, sector_etf_20d_returns, all_sector_returns)

        signals = {
            **mom_ranked.get(ticker, {"mom_5d": 50, "mom_20d": 50, "rs_spy": 50}),
            "rsi_14": rsi_score,
            "macd_cross": macd_score,
            "vol_surge": vol_surge,
            "breakout_52w": breakout,
            "news_sentiment": news_sent,
            "earnings_flag": earn_flag,
            "sector_strength": sect_strength,
        }

        raw_score = _composite(signals)

        # Hard vetoes
        vetoed = False
        veto_reason = ""
        realized_vol = compute_realized_vol(df)
        gap_dn = gap_down_check(df, threshold=0.07, lookback=3)
        if days_to_earn is not None and 0 <= days_to_earn <= 2:
            vetoed = True
            veto_reason = f"Earnings in {days_to_earn}d"
        elif realized_vol is not None and realized_vol > 0.80:
            vetoed = True
            veto_reason = f"Vol={realized_vol:.0%} >80%"
        elif gap_dn and signals["news_sentiment"] < 40:
            vetoed = True
            veto_reason = "Gap-down on negative news"

        final_score = 0.0 if vetoed else round(raw_score, 2)

        # Risk inputs
        atr = compute_atr(df)
        atr_pct = compute_atr_pct(df)
        last_close = float(df["Close"].iloc[-1]) if not df.empty else None

        # Entry / stop / target
        if last_close and atr:
            entry_low = round(last_close - 0.5 * atr, 2)
            entry_high = round(last_close + 0.5 * atr, 2)
            stop = round(entry_low - cfg.risk.stop_multiplier * atr, 2)
            target = round(entry_high + cfg.risk.target_multiplier * atr, 2)
            risk_per_share = entry_low - stop
            position_hint = (
                round(cfg.risk.portfolio_risk_per_trade / risk_per_share, 4)
                if risk_per_share > 0
                else None
            )
            rr = round((target - entry_high) / (entry_low - stop), 2) if (entry_low - stop) > 0 else None
        else:
            entry_low = entry_high = stop = target = position_hint = rr = None

        rows.append({
            "ticker": ticker,
            "score": final_score,
            "vetoed": vetoed,
            "veto_reason": veto_reason,
            "last_close": last_close,
            "atr": atr,
            "atr_pct": atr_pct,
            "realized_vol": realized_vol,
            "entry_low": entry_low,
            "entry_high": entry_high,
            "stop": stop,
            "target": target,
            "rr": rr,
            "position_hint": position_hint,
            "rsi": rsi_val,
            **signals,
            "mom_5d_raw": mom_raw.get(ticker, {}).get("mom_5d_raw"),
            "sector": sector,
            "sector_etf": sector_etf,
        })

    df_out = pd.DataFrame(rows)
    return df_out.sort_values("score", ascending=False).reset_index(drop=True)


def top_picks(
    scored_df: pd.DataFrame,
    n: int,
    exclude_vetoed: bool = True,
) -> pd.DataFrame:
    df = scored_df[~scored_df["vetoed"]] if exclude_vetoed else scored_df
    return df.head(n).reset_index(drop=True)

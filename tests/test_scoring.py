"""Tests for composite scoring — bounds and veto logic."""
from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from stock_agent.scoring import build_scores, top_picks, _composite


class TestComposite:
    def test_all_50_gives_50(self):
        signals = {k: 50.0 for k in [
            "mom_5d", "mom_20d", "rs_spy", "rsi_14", "macd_cross",
            "vol_surge", "breakout_52w", "news_sentiment", "earnings_flag", "sector_strength",
        ]}
        score = _composite(signals)
        assert abs(score - 50.0) < 0.1

    def test_all_100_gives_100(self):
        signals = {k: 100.0 for k in [
            "mom_5d", "mom_20d", "rs_spy", "rsi_14", "macd_cross",
            "vol_surge", "breakout_52w", "news_sentiment", "earnings_flag", "sector_strength",
        ]}
        score = _composite(signals)
        assert abs(score - 100.0) < 0.1

    def test_all_0_gives_0(self):
        signals = {k: 0.0 for k in [
            "mom_5d", "mom_20d", "rs_spy", "rsi_14", "macd_cross",
            "vol_surge", "breakout_52w", "news_sentiment", "earnings_flag", "sector_strength",
        ]}
        score = _composite(signals)
        assert abs(score - 0.0) < 0.1

    def test_weights_sum_to_1(self):
        from stock_agent.config import cfg
        w = cfg.weights
        total = (
            w.mom_5d + w.mom_20d + w.rs_spy + w.rsi_14 + w.macd_cross
            + w.vol_surge + w.breakout_52w + w.news_sentiment + w.earnings_flag + w.sector_strength
        )
        assert abs(total - 1.0) < 0.001


class TestBuildScores:
    def test_scores_bounded(self, synthetic_ohlcv):
        tickers = ["AAA", "BBB"]
        prices_map = {t: synthetic_ohlcv.copy() for t in tickers}
        spy_df = synthetic_ohlcv.copy()

        df = build_scores(
            tickers=tickers,
            prices_map=prices_map,
            spy_df=spy_df,
            headlines_map={t: [] for t in tickers},
            sector_etf_20d_returns={},
            fundamentals_map={t: {} for t in tickers},
            earnings_days_map={t: None for t in tickers},
        )
        assert not df.empty
        assert (df["score"] >= 0).all()
        assert (df["score"] <= 100).all()

    def test_veto_imminent_earnings(self, synthetic_ohlcv):
        tickers = ["XYZ"]
        prices_map = {"XYZ": synthetic_ohlcv.copy()}
        df = build_scores(
            tickers=tickers,
            prices_map=prices_map,
            spy_df=synthetic_ohlcv,
            headlines_map={"XYZ": []},
            sector_etf_20d_returns={},
            fundamentals_map={"XYZ": {}},
            earnings_days_map={"XYZ": 1},  # earnings tomorrow → veto
        )
        assert df.iloc[0]["score"] == 0.0
        assert bool(df.iloc[0]["vetoed"]) is True

    def test_top_picks_excludes_vetoed(self, synthetic_ohlcv):
        tickers = ["A", "B", "C"]
        prices_map = {t: synthetic_ohlcv.copy() for t in tickers}
        earnings_map = {"A": 1, "B": None, "C": None}  # A vetoed
        df = build_scores(
            tickers=tickers,
            prices_map=prices_map,
            spy_df=synthetic_ohlcv,
            headlines_map={t: [] for t in tickers},
            sector_etf_20d_returns={},
            fundamentals_map={t: {} for t in tickers},
            earnings_days_map=earnings_map,
        )
        picks = top_picks(df, n=3)
        assert "A" not in picks["ticker"].tolist()

"""Tests for each signal module — feed synthetic OHLCV, assert expected ranges."""
from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from stock_agent.signals.breakout import compute_breakout_52w, gap_down_check
from stock_agent.signals.flow import compute_volume_surge
from stock_agent.signals.momentum import compute_return, percentile_rank
from stock_agent.signals.risk import compute_atr, compute_atr_pct, compute_realized_vol
from stock_agent.signals.sentiment import compute_news_sentiment, score_text
from stock_agent.signals.technical import compute_rsi, score_rsi, compute_macd_score, compute_earnings_flag


class TestRSI:
    def test_returns_in_range(self, synthetic_ohlcv):
        rsi = compute_rsi(synthetic_ohlcv)
        assert rsi is not None
        assert 0 <= rsi <= 100

    def test_none_on_short_series(self, small_ohlcv):
        assert compute_rsi(small_ohlcv) is None

    def test_score_extremes(self):
        assert score_rsi(25) == 20.0
        assert score_rsi(85) == 20.0
        assert score_rsi(60) == 100.0
        assert 20 <= score_rsi(40) <= 100

    def test_score_none_returns_neutral(self):
        assert score_rsi(None) == 50.0


class TestMACD:
    def test_returns_valid_score(self, synthetic_ohlcv):
        score = compute_macd_score(synthetic_ohlcv)
        assert score in (20.0, 50.0, 100.0)

    def test_short_series_neutral(self, small_ohlcv):
        assert compute_macd_score(small_ohlcv) == 50.0


class TestMomentum:
    def test_return_values(self, synthetic_ohlcv):
        r5 = compute_return(synthetic_ohlcv, 5)
        r20 = compute_return(synthetic_ohlcv, 20)
        assert r5 is not None
        assert r20 is not None
        assert isinstance(r5, float)

    def test_percentile_rank_bounds(self):
        values = {"A": 10.0, "B": 5.0, "C": 8.0, "D": None}
        for t in values:
            rank = percentile_rank(values, t)
            assert 0 <= rank <= 100

    def test_percentile_rank_ordering(self):
        values = {"A": 1.0, "B": 2.0, "C": 3.0}
        assert percentile_rank(values, "A") < percentile_rank(values, "B")
        assert percentile_rank(values, "B") < percentile_rank(values, "C")


class TestBreakout:
    def test_within_5pct_of_high(self, synthetic_ohlcv):
        # Artificially set last close very close to 52w high
        df = synthetic_ohlcv.copy()
        high52 = df["High"].tail(252).max()
        df.loc[df.index[-1], "Close"] = high52 * 0.97
        assert compute_breakout_52w(df) == 90.0

    def test_far_from_high(self, synthetic_ohlcv):
        df = synthetic_ohlcv.copy()
        high52 = df["High"].tail(252).max()
        df.loc[df.index[-1], "Close"] = high52 * 0.80
        assert compute_breakout_52w(df) == 40.0

    def test_no_gap_down(self, synthetic_ohlcv):
        assert not gap_down_check(synthetic_ohlcv, threshold=0.50)

    def test_gap_down_detected(self):
        dates = pd.date_range(end="2026-05-14", periods=10, freq="B")
        close = np.ones(10) * 100.0
        open_ = np.ones(10) * 100.0
        open_[-1] = 88.0  # 12% gap down
        df = pd.DataFrame(
            {"Open": open_, "High": close * 1.01, "Low": close * 0.99, "Close": close, "Volume": np.ones(10) * 1e6},
            index=dates,
        )
        assert gap_down_check(df, threshold=0.07, lookback=3)


class TestFlow:
    def test_high_volume_scores_100(self, synthetic_ohlcv):
        df = synthetic_ohlcv.copy()
        avg = float(df["Volume"].iloc[-21:-1].mean())
        df.loc[df.index[-1], "Volume"] = avg * 3
        assert compute_volume_surge(df) == 100.0

    def test_low_volume_scores_30(self, synthetic_ohlcv):
        df = synthetic_ohlcv.copy()
        avg = float(df["Volume"].iloc[-21:-1].mean())
        df.loc[df.index[-1], "Volume"] = avg * 0.5
        assert compute_volume_surge(df) == 30.0

    def test_mid_volume_between_60_100(self, synthetic_ohlcv):
        df = synthetic_ohlcv.copy()
        avg = float(df["Volume"].iloc[-21:-1].mean())
        df.loc[df.index[-1], "Volume"] = avg * 1.5
        score = compute_volume_surge(df)
        assert 60 <= score <= 100


class TestRisk:
    def test_atr_positive(self, synthetic_ohlcv):
        atr = compute_atr(synthetic_ohlcv)
        assert atr is not None and atr > 0

    def test_atr_pct_small(self, synthetic_ohlcv):
        pct = compute_atr_pct(synthetic_ohlcv)
        assert pct is not None and 0 < pct < 1

    def test_realized_vol_annualized(self, synthetic_ohlcv):
        vol = compute_realized_vol(synthetic_ohlcv)
        assert vol is not None and 0 < vol < 5  # >500% would be extreme


class TestSentiment:
    def test_score_text_range(self):
        pos = score_text("Excellent quarterly earnings crush estimates")
        neg = score_text("Terrible crash, massive losses reported")
        assert -1 <= pos <= 1
        assert -1 <= neg <= 1
        assert pos > neg

    def test_empty_headlines_neutral(self):
        assert compute_news_sentiment([]) == 50.0

    def test_positive_headlines_above_50(self):
        headlines = [{"title": "Company beats earnings", "summary": "Record profit growth"}] * 5
        score = compute_news_sentiment(headlines)
        assert score > 50

    def test_score_in_range(self):
        headlines = [{"title": "Mixed results reported", "summary": "Revenue up, margins down"}]
        score = compute_news_sentiment(headlines)
        assert 0 <= score <= 100


class TestEarningsFlag:
    def test_imminent_earnings_zero(self):
        assert compute_earnings_flag(2) == 0.0
        assert compute_earnings_flag(0) == 0.0

    def test_no_earnings_neutral(self):
        assert compute_earnings_flag(None) == 50.0
        assert compute_earnings_flag(10) == 50.0

    def test_positive_surprise_boost(self):
        assert compute_earnings_flag(10, had_positive_surprise=True) == 70.0

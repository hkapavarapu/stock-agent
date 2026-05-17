"""Tests for report rendering — assert structure and disclaimer present."""
from __future__ import annotations

import pandas as pd
import pytest

from stock_agent.report.markdown import render_markdown, DISCLAIMER
from stock_agent.report.json_sidecar import render_json


def _mock_pick_df(tickers: list[str]) -> pd.DataFrame:
    rows = []
    for t in tickers:
        rows.append({
            "ticker": t,
            "score": 75.0,
            "vetoed": False,
            "veto_reason": "",
            "last_close": 100.0,
            "atr": 2.0,
            "atr_pct": 0.02,
            "realized_vol": 0.25,
            "entry_low": 99.0,
            "entry_high": 101.0,
            "stop": 96.0,
            "target": 106.0,
            "rr": 1.67,
            "position_hint": 0.0033,
            "rsi": 58.0,
            "mom_5d": 60.0,
            "mom_20d": 55.0,
            "rs_spy": 65.0,
            "rsi_14": 80.0,
            "macd_cross": 100.0,
            "vol_surge": 80.0,
            "breakout_52w": 70.0,
            "news_sentiment": 60.0,
            "earnings_flag": 50.0,
            "sector_strength": 55.0,
            "mom_5d_raw": 2.5,
            "sector": "Technology",
            "sector_etf": "XLK",
        })
    return pd.DataFrame(rows)


@pytest.fixture
def mock_macro():
    return {
        "vix_last": 18.5,
        "spy_5d": 1.2,
        "qqq_5d": 1.8,
        "tlt_5d": -0.3,
        "uup_5d": 0.1,
        "regime": "Neutral",
        "top_sectors": [("XLK", 2.1), ("XLF", 1.5), ("XLI", 1.0)],
        "bottom_sectors": [("XLU", -0.5), ("XLRE", -0.8), ("XLE", -1.2)],
        "sector_5d": {"XLK": 2.1, "XLF": 1.5},
    }


@pytest.fixture
def mock_fundamentals():
    return {
        "AAPL": {"shortName": "Apple Inc.", "sector": "Technology"},
        "MSFT": {"shortName": "Microsoft Corp.", "sector": "Technology"},
        "SPY": {"shortName": "SPDR S&P 500 ETF", "sector": None},
    }


class TestMarkdownReport:
    def test_renders_without_error(self, mock_macro, mock_fundamentals):
        stock_df = _mock_pick_df(["AAPL", "MSFT"])
        etf_df = _mock_pick_df(["SPY"])
        watch_df = _mock_pick_df(["GOOG"])

        md = render_markdown(
            date_str="2026-05-14",
            macro=mock_macro,
            stock_picks_df=stock_df,
            etf_picks_df=etf_df,
            watchlist_df=watch_df,
            fundamentals_map=mock_fundamentals,
            earnings_days_map={},
            vetoed_tickers=[],
        )
        assert isinstance(md, str)
        assert len(md) > 500

    def test_contains_disclaimer(self, mock_macro, mock_fundamentals):
        stock_df = _mock_pick_df(["AAPL"])
        etf_df = _mock_pick_df(["SPY"])
        watch_df = _mock_pick_df(["GOOG"])

        md = render_markdown(
            date_str="2026-05-14",
            macro=mock_macro,
            stock_picks_df=stock_df,
            etf_picks_df=etf_df,
            watchlist_df=watch_df,
            fundamentals_map=mock_fundamentals,
            earnings_days_map={},
            vetoed_tickers=[],
        )
        assert "not financial advice" in md.lower()
        assert "solely responsible" in md.lower()

    def test_contains_key_sections(self, mock_macro, mock_fundamentals):
        stock_df = _mock_pick_df(["AAPL"])
        etf_df = _mock_pick_df(["SPY"])
        watch_df = _mock_pick_df(["GOOG"])

        md = render_markdown(
            date_str="2026-05-14",
            macro=mock_macro,
            stock_picks_df=stock_df,
            etf_picks_df=etf_df,
            watchlist_df=watch_df,
            fundamentals_map=mock_fundamentals,
            earnings_days_map={},
            vetoed_tickers=[],
        )
        assert "## Macro Snapshot" in md
        assert "## Top Stock Picks" in md
        assert "## Top ETF Picks" in md
        assert "## Watchlist" in md
        assert "## Risk Notes" in md
        assert "2026-05-14" in md

    def test_ticker_appears_in_report(self, mock_macro, mock_fundamentals):
        stock_df = _mock_pick_df(["AAPL"])
        etf_df = _mock_pick_df(["SPY"])
        watch_df = pd.DataFrame()

        md = render_markdown(
            date_str="2026-05-14",
            macro=mock_macro,
            stock_picks_df=stock_df,
            etf_picks_df=etf_df,
            watchlist_df=watch_df,
            fundamentals_map=mock_fundamentals,
            earnings_days_map={},
            vetoed_tickers=[],
        )
        assert "AAPL" in md
        assert "SPY" in md


class TestJsonSidecar:
    def test_renders_valid_structure(self, mock_macro):
        stock_df = _mock_pick_df(["AAPL"])
        etf_df = _mock_pick_df(["SPY"])
        watch_df = _mock_pick_df(["GOOG"])

        payload = render_json(
            date_str="2026-05-14",
            macro=mock_macro,
            stock_picks_df=stock_df,
            etf_picks_df=etf_df,
            watchlist_df=watch_df,
            earnings_days_map={},
        )
        assert payload["date"] == "2026-05-14"
        assert "stock_picks" in payload
        assert "etf_picks" in payload
        assert "macro" in payload
        assert len(payload["stock_picks"]) == 1
        assert payload["stock_picks"][0]["ticker"] == "AAPL"

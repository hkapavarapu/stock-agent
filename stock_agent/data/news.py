from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

import feedparser

from stock_agent.utils.logging import get_logger

log = get_logger("data.news")

_YAHOO_RSS = "https://feeds.finance.yahoo.com/rss/2.0/headline?s={ticker}&region=US&lang=en-US"


def _parse_date(entry) -> datetime | None:
    for field in ("published_parsed", "updated_parsed"):
        val = getattr(entry, field, None)
        if val:
            try:
                return datetime(*val[:6], tzinfo=timezone.utc)
            except Exception:
                pass
    return None


def fetch_headlines(
    ticker: str,
    days_back: int = 30,
    max_headlines: int = 20,
) -> list[dict]:
    """
    Fetch recent news headlines for ticker via Yahoo Finance RSS.
    Returns list of {title, published, source, summary}.
    """
    url = _YAHOO_RSS.format(ticker=ticker)
    cutoff = datetime.now(tz=timezone.utc) - timedelta(days=days_back)

    try:
        feed = feedparser.parse(url)
        headlines = []
        for entry in feed.entries:
            dt = _parse_date(entry)
            if dt and dt < cutoff:
                continue
            headlines.append({
                "title": getattr(entry, "title", ""),
                "published": dt.isoformat() if dt else None,
                "source": getattr(entry, "source", {}).get("title", "Yahoo Finance"),
                "summary": getattr(entry, "summary", ""),
            })
            if len(headlines) >= max_headlines:
                break
        return headlines
    except Exception as e:
        log.debug(f"News fetch failed for {ticker}: {e}")
        return []


def fetch_headlines_batch(
    tickers: list[str],
    days_back: int = 30,
    max_headlines: int = 20,
) -> dict[str, list[dict]]:
    return {t: fetch_headlines(t, days_back, max_headlines) for t in tickers}

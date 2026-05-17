from __future__ import annotations

from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

from stock_agent.utils.logging import get_logger

log = get_logger("signals.sentiment")

_analyzer = SentimentIntensityAnalyzer()


def score_text(text: str) -> float:
    """Return VADER compound score (-1 to +1)."""
    return _analyzer.polarity_scores(text)["compound"]


def compute_news_sentiment(headlines: list[dict], days_back: int = 7) -> float:
    """
    Mean VADER compound score over recent headlines mapped to 0–100.
    compound in [-1, 1] → score = (compound + 1) / 2 * 100
    """
    if not headlines:
        return 50.0  # neutral

    scores = []
    for h in headlines[:20]:  # cap at 20
        text = f"{h.get('title', '')} {h.get('summary', '')}"
        scores.append(score_text(text))

    if not scores:
        return 50.0

    mean_compound = sum(scores) / len(scores)
    return round((mean_compound + 1) / 2 * 100, 2)

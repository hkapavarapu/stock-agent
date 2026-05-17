from __future__ import annotations

from datetime import date, timedelta

import pandas_market_calendars as mcal


_NYSE = mcal.get_calendar("NYSE")


def is_trading_day(d: date) -> bool:
    schedule = _NYSE.schedule(start_date=str(d), end_date=str(d))
    return not schedule.empty


def prev_trading_day(d: date | None = None) -> date:
    if d is None:
        d = date.today()
    check = d - timedelta(days=1)
    for _ in range(10):
        if is_trading_day(check):
            return check
        check -= timedelta(days=1)
    raise RuntimeError("Could not find previous trading day")


def next_trading_day(d: date | None = None) -> date:
    if d is None:
        d = date.today()
    check = d + timedelta(days=1)
    for _ in range(10):
        if is_trading_day(check):
            return check
        check += timedelta(days=1)
    raise RuntimeError("Could not find next trading day")


def n_trading_days_ahead(n: int, from_date: date | None = None) -> date:
    d = from_date or date.today()
    count = 0
    check = d + timedelta(days=1)
    while count < n:
        if is_trading_day(check):
            count += 1
            if count == n:
                return check
        check += timedelta(days=1)
    return check


def trading_days_between(start: date, end: date) -> list[date]:
    schedule = _NYSE.schedule(start_date=str(start), end_date=str(end))
    return [d.date() for d in schedule.index]


def most_recent_trading_day(d: date | None = None) -> date:
    if d is None:
        d = date.today()
    if is_trading_day(d):
        return d
    return prev_trading_day(d)

"""
APScheduler-based daily runner.

Usage:
    python -m stock_agent.schedule

Runs the pipeline at 07:30 ET every Mon–Fri, skipping US market holidays.
Run under tmux or systemd for persistence.
"""
from __future__ import annotations

import sys
from datetime import date

from apscheduler.schedulers.blocking import BlockingScheduler
from apscheduler.triggers.cron import CronTrigger

from stock_agent.config import cfg
from stock_agent.utils.calendar import is_trading_day
from stock_agent.utils.logging import get_logger, setup_logging


def _job() -> None:
    log = get_logger("schedule")
    today = date.today()
    if not is_trading_day(today):
        log.info(f"Skipping {today} — not a trading day")
        return
    log.info(f"Scheduled run for {today}")
    from stock_agent.run import _run_pipeline
    _run_pipeline(as_of=today)


def main() -> None:
    setup_logging(cfg.logs_dir_path())
    log = get_logger("schedule")

    hour, minute = cfg.run.run_time.split(":")
    scheduler = BlockingScheduler(timezone=cfg.run.timezone)
    scheduler.add_job(
        _job,
        trigger=CronTrigger(
            day_of_week="mon-fri",
            hour=int(hour),
            minute=int(minute),
            timezone=cfg.run.timezone,
        ),
        id="daily_stock_report",
        name="Daily Stock & ETF Report",
        misfire_grace_time=1800,
    )
    log.info(f"Scheduler started — will run at {cfg.run.run_time} {cfg.run.timezone} Mon–Fri")
    try:
        scheduler.start()
    except (KeyboardInterrupt, SystemExit):
        log.info("Scheduler stopped")


if __name__ == "__main__":
    main()

"""Background daily scheduler for AI Learning Radar live issue generation."""

from __future__ import annotations

import asyncio
from contextlib import suppress
from datetime import datetime
import sys
from typing import Any

from app.core.config import settings
from app.core.db import async_session
from app.core.logger import logger
from app.services.learn_radar_collector import generate_live_daily_issue
from app.services.learn_radar_service import get_live_issue_if_ready


class LearnRadarScheduler:
    """In-process periodic scheduler checking daily radar generation once every 30 minutes."""

    def __init__(self, interval_seconds: int = 1800) -> None:
        self.interval_seconds = max(60, int(interval_seconds))
        self._task: asyncio.Task | None = None
        self._stopped = asyncio.Event()

    @property
    def running(self) -> bool:
        return self._task is not None and not self._task.done()

    async def run_once(self, *, now: datetime | None = None) -> dict[str, Any]:
        """Generate today's live_daily issue if the scheduled hour has passed and it is missing."""

        current = now or datetime.now()
        issue_date = current.strftime("%Y-%m-%d")
        target_hour = max(0, min(23, int(settings.LEARN_RADAR_DAILY_HOUR)))
        if current.hour < target_hour:
            return {
                "status": "before_scheduled_hour",
                "issue_date": issue_date,
                "target_hour": target_hour,
            }

        async with async_session() as session:
            existing = await get_live_issue_if_ready(session, issue_date)
            if existing is not None:
                return {
                    "status": "already_exists",
                    "issue_date": issue_date,
                }
            issue = await generate_live_daily_issue(
                session,
                issue_date=issue_date,
                force=False,
                generate_images_count=3,
            )
            return {
                "status": "generated",
                "issue_date": issue_date,
                "item_count": len(issue.get("items") or []),
            }

    async def _loop(self) -> None:
        # Short initial delay so API startup finishes cleanly before background network calls.
        try:
            await asyncio.wait_for(self._stopped.wait(), timeout=5)
            return
        except TimeoutError:
            pass

        while not self._stopped.is_set():
            try:
                summary = await self.run_once()
                if summary.get("status") == "generated":
                    logger.info(
                        "Learn Radar daily issue scheduled generation completed: "
                        f"date={summary.get('issue_date')} items={summary.get('item_count')}"
                    )
            except Exception as exc:
                logger.warning(f"Learn Radar scheduled generation failed: {exc}")

            try:
                await asyncio.wait_for(self._stopped.wait(), timeout=self.interval_seconds)
            except TimeoutError:
                continue

    def start(self) -> None:
        if self.running:
            return
        self._stopped.clear()
        self._task = asyncio.create_task(self._loop())

    async def stop(self) -> None:
        self._stopped.set()
        if not self._task:
            return
        self._task.cancel()
        with suppress(asyncio.CancelledError):
            await self._task
        self._task = None


learn_radar_scheduler = LearnRadarScheduler(interval_seconds=1800)


def start_learn_radar_scheduler() -> None:
    """Start the Learn Radar daily scheduler unless under pytest or disabled by config."""

    if "pytest" in sys.modules:
        return
    if not settings.LEARN_RADAR_AUTO_GENERATE_ENABLED:
        return
    learn_radar_scheduler.start()


async def stop_learn_radar_scheduler() -> None:
    """Stop the Learn Radar daily scheduler if running."""

    await learn_radar_scheduler.stop()

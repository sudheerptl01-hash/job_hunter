from __future__ import annotations

import calendar
from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.app.db.models import UsageEvent, User
from backend.app.schemas import UsageSummary, UserTier


@dataclass(slots=True)
class UsageDecision:
    allowed: bool
    summary: UsageSummary


class UsageService:
    def __init__(self, free_monthly_analysis_limit: int) -> None:
        self.free_monthly_analysis_limit = free_monthly_analysis_limit

    def get_summary(self, db: Session, user: User) -> UsageSummary:
        start, end = self._period_bounds()
        analyses_used = db.scalar(
            select(func.count())
            .select_from(UsageEvent)
            .where(
                UsageEvent.user_id == user.id,
                UsageEvent.event_type == "analysis",
                UsageEvent.created_at >= start,
                UsageEvent.created_at < end,
            )
        ) or 0

        tier = UserTier(user.tier)
        limit = None if tier != UserTier.free else self.free_monthly_analysis_limit
        remaining = None if limit is None else max(limit - int(analyses_used), 0)
        return UsageSummary(
            analyses_used=int(analyses_used),
            analyses_limit=limit,
            analyses_remaining=remaining,
            period=self._period_label(start),
            upgrade_required=bool(remaining == 0 if remaining is not None else False),
        )

    def check_can_analyze(self, db: Session, user: User) -> UsageDecision:
        summary = self.get_summary(db, user)
        if user.tier != UserTier.free.value:
            return UsageDecision(True, summary.model_copy(update={"upgrade_required": False}))
        allowed = (summary.analyses_remaining or 0) > 0
        return UsageDecision(allowed, summary.model_copy(update={"upgrade_required": not allowed}))

    def record_analysis(self, db: Session, user: User) -> UsageSummary:
        db.add(UsageEvent(user_id=user.id, event_type="analysis"))
        db.commit()
        return self.get_summary(db, user)

    @staticmethod
    def _period_bounds() -> tuple[datetime, datetime]:
        now = datetime.now(UTC)
        start = datetime(now.year, now.month, 1, tzinfo=UTC)
        if now.month == 12:
            end = datetime(now.year + 1, 1, 1, tzinfo=UTC)
        else:
            end = datetime(now.year, now.month + 1, 1, tzinfo=UTC)
        return start, end

    @staticmethod
    def _period_label(start: datetime) -> str:
        return f"{calendar.month_name[start.month]} {start.year}"


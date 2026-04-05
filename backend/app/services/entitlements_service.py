from __future__ import annotations

from backend.app.schemas import PricingPlan, UsageSummary, UserTier


class EntitlementsService:
    def __init__(self, free_monthly_analysis_limit: int) -> None:
        self.free_monthly_analysis_limit = free_monthly_analysis_limit

    def pricing_plans(self) -> list[PricingPlan]:
        return [
            PricingPlan(
                name="Free",
                price="$0",
                cta="Start Free",
                highlighted=False,
                description="Best for trying the product and getting instant resume feedback.",
                features=[
                    f"{self.free_monthly_analysis_limit} analyses per month",
                    "Resume score",
                    "Skill gap insights",
                    "Improvement tips",
                ],
            ),
            PricingPlan(
                name="Pro",
                price="$19/mo",
                cta="Unlock Unlimited Analyses",
                highlighted=True,
                description="Built for active job seekers who want faster feedback loops and better targeting.",
                features=[
                    "Unlimited analyses",
                    "Job description matching",
                    "Priority suggestions",
                    "Saved insight history",
                ],
            ),
            PricingPlan(
                name="Premium",
                price="$49/mo",
                cta="Join Premium Waitlist",
                highlighted=False,
                coming_soon=True,
                description="For candidates who want AI-powered job search execution, not just insights.",
                features=[
                    "Everything in Pro",
                    "Auto-apply agents",
                    "Application tracking",
                    "Smart job outreach",
                ],
            ),
        ]

    @staticmethod
    def upgrade_message(usage: UsageSummary, tier: UserTier) -> str | None:
        if tier != UserTier.free:
            return None
        if usage.analyses_remaining == 0:
            return "Unlock unlimited analyses to keep improving your resume without waiting for next month."
        if usage.analyses_remaining == 1:
            return "You have one free analysis left. Upgrade to keep your momentum."
        return None


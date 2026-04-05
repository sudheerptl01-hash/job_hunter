from __future__ import annotations

from enum import Enum
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


class ComparisonMode(str, Enum):
    market = "market"
    job_description = "job_description"


class UserTier(str, Enum):
    free = "free"
    pro = "pro"
    premium = "premium"


class HealthResponse(BaseModel):
    status: str = "ok"
    service: str
    environment: str


class UserSummary(BaseModel):
    id: str
    email: EmailStr
    full_name: str
    tier: UserTier


class AuthRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=120)


class AuthLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=120)
    totp_code: str | None = Field(default=None, min_length=6, max_length=8)


class GoogleAuthRequest(BaseModel):
    id_token: str = Field(..., min_length=20)


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserSummary


class UsageSummary(BaseModel):
    analyses_used: int
    analyses_limit: int | None
    analyses_remaining: int | None
    period: str
    upgrade_required: bool = False


class UploadResumeResponse(BaseModel):
    resume_id: str
    filename: str
    page_count: int
    cached: bool
    resume_highlights: str
    latest_analysis_id: str | None = None
    usage: UsageSummary


class ResumeAnalysisRequest(BaseModel):
    resume_id: str = Field(..., min_length=16)
    comparison_mode: ComparisonMode = ComparisonMode.market
    job_description: str | None = Field(default=None, min_length=50)


class RoleMatch(BaseModel):
    title: str
    score: int = Field(..., ge=0, le=100)
    rationale: str
    top_skills: list[str]


class ResumeAnalysisResponse(BaseModel):
    analysis_id: str
    resume_id: str
    comparison_mode: ComparisonMode
    reference_label: str
    resume_highlights: str
    comparison_summary: str
    extracted_skills: list[str]
    strengths: list[str]
    missing_skills: list[str]
    suggestions: list[str]
    resume_score: int = Field(..., ge=0, le=100)
    role_matches: list[RoleMatch]
    created_at: str
    reused_insights: bool = False
    usage: UsageSummary


class RecentAnalysis(BaseModel):
    analysis_id: str
    reference_label: str
    comparison_mode: ComparisonMode
    resume_score: int
    created_at: str


class PricingPlan(BaseModel):
    name: Literal["Free", "Pro", "Premium"]
    price: str
    cta: str
    highlighted: bool
    coming_soon: bool = False
    description: str
    features: list[str]


class DashboardResponse(BaseModel):
    user: UserSummary
    usage: UsageSummary
    recent_analyses: list[RecentAnalysis]
    plans: list[PricingPlan]
    upgrade_message: str | None = None


class BillingCheckoutRequest(BaseModel):
    plan: UserTier


class CheckoutSessionResponse(BaseModel):
    checkout_url: str


class BillingPortalResponse(BaseModel):
    portal_url: str


class TotpStatusResponse(BaseModel):
    enabled: bool
    pending_setup: bool = False


class TotpSetupResponse(BaseModel):
    enabled: bool
    manual_entry_key: str
    provisioning_uri: str


class TotpCodeRequest(BaseModel):
    code: str = Field(..., min_length=6, max_length=8)


class MessageResponse(BaseModel):
    message: str

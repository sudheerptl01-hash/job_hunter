from fastapi import APIRouter, Request

from backend.app.schemas import PricingPlan

router = APIRouter(tags=["plans"])


@router.get("/plans", response_model=list[PricingPlan])
def get_plans(request: Request) -> list[PricingPlan]:
    return request.app.state.entitlements_service.pricing_plans()


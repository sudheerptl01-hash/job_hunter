from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from backend.app.api.dependencies import get_billing_service, get_current_user, get_db, get_stripe_signature
from backend.app.db.models import User
from backend.app.schemas import BillingCheckoutRequest, BillingPortalResponse, CheckoutSessionResponse, PricingPlan
from backend.app.services.billing_service import BillingService
from backend.app.services.entitlements_service import EntitlementsService

router = APIRouter(prefix="/billing", tags=["billing"])


@router.post("/checkout", response_model=CheckoutSessionResponse)
def create_checkout(
    payload: BillingCheckoutRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    billing: BillingService = Depends(get_billing_service),
) -> CheckoutSessionResponse:
    return billing.create_checkout_session(db, user, payload)


@router.get("/portal", response_model=BillingPortalResponse)
def create_portal(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    billing: BillingService = Depends(get_billing_service),
) -> BillingPortalResponse:
    return billing.create_portal_session(db, user)


@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    stripe_signature: str | None = Depends(get_stripe_signature),
    db: Session = Depends(get_db),
    billing: BillingService = Depends(get_billing_service),
):
    payload = await request.body()
    return billing.handle_webhook(db, payload, stripe_signature)


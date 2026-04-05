from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

import stripe
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.app.config import Settings
from backend.app.db.models import Subscription, User
from backend.app.schemas import BillingCheckoutRequest, BillingPortalResponse, CheckoutSessionResponse, UserTier


class BillingService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        stripe.api_key = settings.stripe_secret_key

    def create_checkout_session(self, db: Session, user: User, payload: BillingCheckoutRequest) -> CheckoutSessionResponse:
        if payload.plan not in {UserTier.pro, UserTier.premium}:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Free plan does not require checkout.")

        price_id = self._price_for_plan(payload.plan)
        if not stripe.api_key or not price_id:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Billing is not configured yet.",
            )

        customer_id = self._ensure_customer(db, user)
        checkout = stripe.checkout.Session.create(
            customer=customer_id,
            mode="subscription",
            line_items=[{"price": price_id, "quantity": 1}],
            success_url=f"{self.settings.frontend_app_url}/dashboard?billing=success",
            cancel_url=f"{self.settings.frontend_app_url}/pricing?billing=cancelled",
            metadata={"user_id": user.id, "plan": payload.plan.value},
        )
        return CheckoutSessionResponse(checkout_url=checkout.url)

    def create_portal_session(self, db: Session, user: User) -> BillingPortalResponse:
        if not stripe.api_key or not user.stripe_customer_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No billing portal is available for this account yet.",
            )

        portal = stripe.billing_portal.Session.create(
            customer=user.stripe_customer_id,
            return_url=f"{self.settings.frontend_app_url}/dashboard",
        )
        return BillingPortalResponse(portal_url=portal.url)

    def handle_webhook(self, db: Session, payload: bytes, signature: str | None) -> dict[str, Any]:
        if not stripe.api_key or not self.settings.stripe_webhook_secret:
            raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Stripe webhook is not configured.")
        if not signature:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing Stripe signature.")

        event = stripe.Webhook.construct_event(payload, signature, self.settings.stripe_webhook_secret)
        event_type = event["type"]
        data = event["data"]["object"]

        if event_type == "checkout.session.completed":
            self._sync_checkout_completed(db, data)
        elif event_type in {"customer.subscription.updated", "customer.subscription.created"}:
            self._sync_subscription(db, data)
        elif event_type == "customer.subscription.deleted":
            self._cancel_subscription(db, data)

        return {"received": True}

    def _ensure_customer(self, db: Session, user: User) -> str:
        if user.stripe_customer_id:
            return user.stripe_customer_id
        customer = stripe.Customer.create(email=user.email, name=user.full_name, metadata={"user_id": user.id})
        user.stripe_customer_id = customer.id
        db.add(user)
        db.commit()
        db.refresh(user)
        return customer.id

    def _sync_checkout_completed(self, db: Session, checkout_session: Any) -> None:
        user_id = checkout_session.get("metadata", {}).get("user_id")
        if not user_id:
            return
        subscription_id = checkout_session.get("subscription")
        if subscription_id:
            subscription = stripe.Subscription.retrieve(subscription_id)
            self._sync_subscription(db, subscription)

    def _sync_subscription(self, db: Session, subscription_payload: Any) -> None:
        customer_id = subscription_payload.get("customer")
        user = db.scalar(select(User).where(User.stripe_customer_id == customer_id))
        if not user:
            return

        plan = self._plan_from_price(subscription_payload["items"]["data"][0]["price"]["id"])
        current_period_end = datetime.fromtimestamp(subscription_payload["current_period_end"], tz=UTC)
        record = db.scalar(select(Subscription).where(Subscription.user_id == user.id))
        if not record:
            record = Subscription(user_id=user.id)
            db.add(record)

        record.stripe_customer_id = customer_id
        record.stripe_subscription_id = subscription_payload["id"]
        record.stripe_price_id = subscription_payload["items"]["data"][0]["price"]["id"]
        record.status = subscription_payload["status"]
        record.plan = plan.value
        record.current_period_end = current_period_end
        user.tier = plan.value if subscription_payload["status"] in {"active", "trialing"} else UserTier.free.value
        db.add(user)
        db.commit()

    def _cancel_subscription(self, db: Session, subscription_payload: Any) -> None:
        customer_id = subscription_payload.get("customer")
        user = db.scalar(select(User).where(User.stripe_customer_id == customer_id))
        if not user:
            return
        record = db.scalar(select(Subscription).where(Subscription.user_id == user.id))
        if record:
            record.status = "canceled"
            record.plan = UserTier.free.value
        user.tier = UserTier.free.value
        db.add(user)
        db.commit()

    def _price_for_plan(self, plan: UserTier) -> str | None:
        if plan == UserTier.pro:
            return self.settings.stripe_pro_price_id
        if plan == UserTier.premium:
            return self.settings.stripe_premium_price_id
        return None

    def _plan_from_price(self, price_id: str | None) -> UserTier:
        if price_id and price_id == self.settings.stripe_premium_price_id:
            return UserTier.premium
        return UserTier.pro


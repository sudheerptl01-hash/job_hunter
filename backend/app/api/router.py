from fastapi import APIRouter

from backend.app.api.routes.auth import router as auth_router
from backend.app.api.routes.billing import router as billing_router
from backend.app.api.routes.dashboard import router as dashboard_router
from backend.app.api.routes.health import router as health_router
from backend.app.api.routes.plans import router as plans_router
from backend.app.api.routes.resumes import router as resumes_router


def build_router() -> APIRouter:
    router = APIRouter()
    router.include_router(health_router)
    router.include_router(auth_router)
    router.include_router(dashboard_router)
    router.include_router(plans_router)
    router.include_router(billing_router)
    router.include_router(resumes_router)
    return router


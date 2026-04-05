from __future__ import annotations

from collections.abc import Generator

from fastapi import Depends, Header, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from backend.app.db.models import User
from backend.app.services.auth_service import AuthService
from backend.app.services.billing_service import BillingService
from backend.app.services.resume_service import ResumeService

security = HTTPBearer(auto_error=False)


def get_db(request: Request) -> Generator[Session, None, None]:
    session_factory = request.app.state.session_factory
    db = session_factory()
    try:
        yield db
    finally:
        db.close()


def get_auth_service(request: Request) -> AuthService:
    return request.app.state.auth_service


def get_resume_service(request: Request) -> ResumeService:
    return request.app.state.resume_service


def get_billing_service(request: Request) -> BillingService:
    return request.app.state.billing_service


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
    db: Session = Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service),
) -> User:
    if not credentials:
        from fastapi import HTTPException, status

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Please sign in to continue.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return auth_service.current_user(db, credentials.credentials)


def get_stripe_signature(stripe_signature: str | None = Header(default=None)) -> str | None:
    return stripe_signature


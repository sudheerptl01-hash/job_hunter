from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.api.dependencies import get_auth_service, get_current_user, get_db
from backend.app.db.models import User
from backend.app.schemas import (
    AuthLoginRequest,
    AuthRegisterRequest,
    AuthResponse,
    GoogleAuthRequest,
    TotpCodeRequest,
    TotpSetupResponse,
    TotpStatusResponse,
    UserSummary,
)
from backend.app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse)
def register(
    payload: AuthRegisterRequest,
    db: Session = Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service),
) -> AuthResponse:
    return auth_service.register(db, payload)


@router.post("/login", response_model=AuthResponse)
def login(
    payload: AuthLoginRequest,
    db: Session = Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service),
) -> AuthResponse:
    return auth_service.login(db, payload)


@router.post("/google", response_model=AuthResponse)
def google_login(
    payload: GoogleAuthRequest,
    db: Session = Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service),
) -> AuthResponse:
    return auth_service.google_login(db, payload)


@router.get("/me", response_model=UserSummary)
def me(
    user: User = Depends(get_current_user),
    auth_service: AuthService = Depends(get_auth_service),
) -> UserSummary:
    return auth_service.user_summary(user)


@router.get("/totp", response_model=TotpStatusResponse)
def totp_status(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service),
) -> TotpStatusResponse:
    return auth_service.totp_status(db, user)


@router.post("/totp/setup", response_model=TotpSetupResponse)
def setup_totp(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service),
) -> TotpSetupResponse:
    return auth_service.initiate_totp_setup(db, user)


@router.post("/totp/enable", response_model=TotpStatusResponse)
def enable_totp(
    payload: TotpCodeRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service),
) -> TotpStatusResponse:
    return auth_service.enable_totp(db, user, payload)


@router.post("/totp/disable", response_model=TotpStatusResponse)
def disable_totp(
    payload: TotpCodeRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service),
) -> TotpStatusResponse:
    return auth_service.disable_totp(db, user, payload)

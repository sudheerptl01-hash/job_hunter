from __future__ import annotations

from datetime import UTC, datetime, timedelta
from secrets import token_urlsafe
from typing import Any

from fastapi import HTTPException, status
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2 import id_token as google_id_token
from jose import JWTError, jwt
from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.orm import Session
import pyotp

from backend.app.config import Settings
from backend.app.db.models import OAuthAccount, TotpCredential, User
from backend.app.schemas import (
    AuthLoginRequest,
    AuthRegisterRequest,
    AuthResponse,
    GoogleAuthRequest,
    TotpCodeRequest,
    TotpSetupResponse,
    TotpStatusResponse,
    UserSummary,
    UserTier,
)


class AuthService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.password_hasher = PasswordHash.recommended()

    def register(self, db: Session, payload: AuthRegisterRequest) -> AuthResponse:
        existing = db.scalar(select(User).where(User.email == payload.email.lower()))
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account already exists for this email.",
            )

        user = User(
            email=payload.email.lower(),
            full_name=payload.full_name.strip(),
            password_hash=self.password_hasher.hash(payload.password),
            tier=UserTier.free.value,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return self._build_auth_response(user)

    def login(self, db: Session, payload: AuthLoginRequest) -> AuthResponse:
        user = db.scalar(select(User).where(User.email == payload.email.lower()))
        if not user or not self.password_hasher.verify(payload.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password.",
            )

        totp_credential = self._totp_credential(db, user.id)
        if totp_credential and totp_credential.enabled:
            if not payload.totp_code:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail={
                        "code": "two_factor_required",
                        "message": "Enter your 6-digit authenticator code to finish signing in.",
                    },
                )
            if not self.verify_totp_code(totp_credential.secret, payload.totp_code):
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="The authenticator code is invalid.",
                )

        return self._build_auth_response(user)

    def google_login(self, db: Session, payload: GoogleAuthRequest) -> AuthResponse:
        if not self.settings.google_client_id:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Google sign-in is not configured yet.",
            )

        try:
            profile = google_id_token.verify_oauth2_token(
                payload.id_token,
                GoogleRequest(),
                self.settings.google_client_id,
            )
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Google sign-in could not be verified.",
            ) from exc

        email = str(profile.get("email", "")).lower()
        subject = str(profile.get("sub", "")).strip()
        if not email or not subject or not profile.get("email_verified"):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Your Google account must have a verified email address.",
            )

        oauth_account = db.scalar(
            select(OAuthAccount).where(
                OAuthAccount.provider == "google",
                OAuthAccount.provider_account_id == subject,
            )
        )
        if oauth_account:
            user = db.get(User, oauth_account.user_id)
            if not user:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Google sign-in could not be completed.",
                )
            return self._build_auth_response(user)

        user = db.scalar(select(User).where(User.email == email))
        if not user:
            user = User(
                email=email,
                full_name=str(profile.get("name") or email.split("@")[0]).strip(),
                password_hash=self.password_hasher.hash(token_urlsafe(32)),
                tier=UserTier.free.value,
            )
            db.add(user)
            db.flush()

        db.add(
            OAuthAccount(
                user_id=user.id,
                provider="google",
                provider_account_id=subject,
            )
        )
        db.commit()
        db.refresh(user)
        return self._build_auth_response(user)

    def totp_status(self, db: Session, user: User) -> TotpStatusResponse:
        credential = self._totp_credential(db, user.id)
        return TotpStatusResponse(
            enabled=bool(credential and credential.enabled),
            pending_setup=bool(credential and not credential.enabled),
        )

    def initiate_totp_setup(self, db: Session, user: User) -> TotpSetupResponse:
        credential = self._totp_credential(db, user.id)
        if credential and credential.enabled:
            return TotpSetupResponse(
                enabled=True,
                manual_entry_key=credential.secret,
                provisioning_uri=self._provisioning_uri(user.email, credential.secret),
            )

        secret = pyotp.random_base32()
        if credential:
            credential.secret = secret
            credential.enabled = False
            db.add(credential)
        else:
            db.add(
                TotpCredential(
                    user_id=user.id,
                    secret=secret,
                    enabled=False,
                )
            )
        db.commit()
        return TotpSetupResponse(
            enabled=False,
            manual_entry_key=secret,
            provisioning_uri=self._provisioning_uri(user.email, secret),
        )

    def enable_totp(self, db: Session, user: User, payload: TotpCodeRequest) -> TotpStatusResponse:
        credential = self._totp_credential(db, user.id)
        if not credential:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Start two-factor setup before verifying a code.",
            )
        if not self.verify_totp_code(credential.secret, payload.code):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="That authenticator code is not valid.",
            )
        credential.enabled = True
        db.add(credential)
        db.commit()
        return TotpStatusResponse(enabled=True, pending_setup=False)

    def disable_totp(self, db: Session, user: User, payload: TotpCodeRequest) -> TotpStatusResponse:
        credential = self._totp_credential(db, user.id)
        if not credential or not credential.enabled:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Two-factor authentication is not enabled for this account.",
            )
        if not self.verify_totp_code(credential.secret, payload.code):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="That authenticator code is not valid.",
            )
        db.delete(credential)
        db.commit()
        return TotpStatusResponse(enabled=False, pending_setup=False)

    def current_user(self, db: Session, token: str) -> User:
        credentials_error = HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
        try:
            payload = jwt.decode(
                token,
                self.settings.jwt_secret_key,
                algorithms=[self.settings.jwt_algorithm],
            )
        except JWTError as exc:
            raise credentials_error from exc

        user_id = payload.get("sub")
        if not user_id:
            raise credentials_error
        user = db.get(User, user_id)
        if not user:
            raise credentials_error
        return user

    def user_summary(self, user: User) -> UserSummary:
        return UserSummary(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            tier=UserTier(user.tier),
        )

    def _build_auth_response(self, user: User) -> AuthResponse:
        token = self._create_access_token(
            {
                "sub": user.id,
                "email": user.email,
                "tier": user.tier,
            }
        )
        return AuthResponse(
            access_token=token,
            user=self.user_summary(user),
        )

    @staticmethod
    def verify_totp_code(secret: str, code: str) -> bool:
        normalized_code = "".join(character for character in code if character.isdigit())
        if len(normalized_code) != 6:
            return False
        return bool(pyotp.TOTP(secret).verify(normalized_code, valid_window=1))

    def _provisioning_uri(self, email: str, secret: str) -> str:
        return pyotp.TOTP(secret).provisioning_uri(name=email, issuer_name=self.settings.app_name)

    @staticmethod
    def _totp_credential(db: Session, user_id: str) -> TotpCredential | None:
        return db.scalar(select(TotpCredential).where(TotpCredential.user_id == user_id))

    def _create_access_token(self, payload: dict[str, Any]) -> str:
        expires_at = datetime.now(UTC) + timedelta(minutes=self.settings.access_token_expire_minutes)
        to_encode = payload | {"exp": expires_at}
        return jwt.encode(
            to_encode,
            self.settings.jwt_secret_key,
            algorithm=self.settings.jwt_algorithm,
        )

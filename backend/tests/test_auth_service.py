import pyotp

from backend.app.config import Settings
from backend.app.services.auth_service import AuthService


def test_password_hashing_round_trip() -> None:
    service = AuthService(Settings(jwt_secret_key="test-secret"))
    hashed = service.password_hasher.hash("secret-pass")

    assert service.password_hasher.verify("secret-pass", hashed)


def test_totp_verification_round_trip() -> None:
    service = AuthService(Settings(jwt_secret_key="test-secret"))
    secret = pyotp.random_base32()
    code = pyotp.TOTP(secret).now()

    assert service.verify_totp_code(secret, code)

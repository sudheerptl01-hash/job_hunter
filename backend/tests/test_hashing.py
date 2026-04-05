from backend.app.utils.hashing import sha256_bytes


def test_sha256_bytes_is_stable() -> None:
    payload = b"resume-pdf-content"
    assert sha256_bytes(payload) == sha256_bytes(payload)


from __future__ import annotations

import hashlib
from uuid import NAMESPACE_URL, uuid5


def sha256_bytes(payload: bytes) -> str:
    return hashlib.sha256(payload).hexdigest()


def sha256_text(payload: str) -> str:
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def stable_uuid(value: str) -> str:
    return str(uuid5(NAMESPACE_URL, value))


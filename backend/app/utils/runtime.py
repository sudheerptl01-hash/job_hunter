from __future__ import annotations

import sys


def ensure_supported_python() -> None:
    if sys.version_info[:2] >= (3, 14):
        raise RuntimeError(
            "Python 3.14+ is not supported by the current LangChain and vector stack in this project. "
            "Use Python 3.11, 3.12, or 3.13."
        )

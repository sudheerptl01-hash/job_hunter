from __future__ import annotations

from pathlib import Path


class PromptLoader:
    def __init__(self, prompt_dir: Path) -> None:
        self.prompt_dir = prompt_dir

    def load(self, name: str, **kwargs: str) -> str:
        template = (self.prompt_dir / name).read_text(encoding="utf-8")
        return template.format(**kwargs)


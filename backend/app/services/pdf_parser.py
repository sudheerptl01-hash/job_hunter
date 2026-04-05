from __future__ import annotations

from dataclasses import dataclass
from io import BytesIO
from pathlib import Path

from fastapi import HTTPException, status
from pypdf import PdfReader


@dataclass(slots=True)
class ParsedResume:
    filename: str
    text: str
    page_count: int
    resume_highlights: str


class PDFParserService:
    def extract(self, payload: bytes, filename: str) -> ParsedResume:
        if not payload.startswith(b"%PDF"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only valid PDF files are supported.",
            )

        reader = PdfReader(BytesIO(payload))
        pages: list[str] = []

        for page in reader.pages:
            text = page.extract_text() or ""
            cleaned = " ".join(text.split())
            if cleaned:
                pages.append(cleaned)

        combined_text = "\n\n".join(pages).strip()
        if not combined_text:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="The uploaded PDF does not contain extractable text.",
            )

        summary = self._build_summary(combined_text)
        return ParsedResume(
            filename=filename,
            text=combined_text,
            page_count=len(reader.pages),
            resume_highlights=summary,
        )

    @staticmethod
    def persist(path: Path, payload: bytes) -> None:
        path.write_bytes(payload)

    @staticmethod
    def _build_summary(text: str) -> str:
        first_sentences = text.replace("\n", " ").split(".")
        summary = ". ".join(sentence.strip() for sentence in first_sentences[:3] if sentence.strip())
        return summary[:320] + ("..." if len(summary) > 320 else "")

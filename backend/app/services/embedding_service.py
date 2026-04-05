from __future__ import annotations

from math import sqrt

from langchain_text_splitters import RecursiveCharacterTextSplitter

from backend.app.config import Settings
from backend.app.services.provider_registry import ProviderRegistry


class EmbeddingService:
    def __init__(self, settings: Settings, providers: ProviderRegistry) -> None:
        self.settings = settings
        self.embeddings = providers.build_embeddings()
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=settings.chunk_size,
            chunk_overlap=settings.chunk_overlap,
        )
        self._vector_size: int | None = None

    def split_text(self, text: str) -> list[str]:
        return [chunk for chunk in self.splitter.split_text(text) if chunk.strip()]

    def embed_documents(self, documents: list[str]) -> list[list[float]]:
        return self.embeddings.embed_documents(documents)

    def embed_query(self, text: str) -> list[float]:
        return self.embeddings.embed_query(text)

    def vector_size(self) -> int:
        if self._vector_size is None:
            self._vector_size = len(self.embed_query("resume dimension probe"))
        return self._vector_size

    @staticmethod
    def cosine_similarity(vector_a: list[float], vector_b: list[float]) -> float:
        numerator = sum(a * b for a, b in zip(vector_a, vector_b, strict=False))
        magnitude_a = sqrt(sum(a * a for a in vector_a))
        magnitude_b = sqrt(sum(b * b for b in vector_b))
        if not magnitude_a or not magnitude_b:
            return 0.0
        return numerator / (magnitude_a * magnitude_b)


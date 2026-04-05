from __future__ import annotations

from typing import Any

from qdrant_client import QdrantClient
from qdrant_client.http import models

from backend.app.config import Settings
from backend.app.services.embedding_service import EmbeddingService
from backend.app.utils.hashing import stable_uuid


class VectorStore:
    def __init__(self, settings: Settings, embedding_service: EmbeddingService) -> None:
        self.settings = settings
        self.embedding_service = embedding_service
        if settings.qdrant_url:
            self.client = QdrantClient(
                url=settings.qdrant_url,
                api_key=settings.qdrant_api_key,
            )
        else:
            self.client = QdrantClient(path=str(settings.qdrant_path_obj))
        self.resume_profiles_collection = "resume_profiles"
        self.resume_chunks_collection = "resume_chunks"
        self.market_collection = "market_profiles"
        self._ensure_collection(self.resume_profiles_collection)
        self._ensure_collection(self.resume_chunks_collection)
        self._ensure_collection(self.market_collection)

    def save_resume_profile(self, *, resume_id: str, filename: str, text: str, user_id: str) -> None:
        embedding = self.embedding_service.embed_query(text)
        self.client.upsert(
            collection_name=self.resume_profiles_collection,
            points=[
                models.PointStruct(
                    id=stable_uuid(resume_id),
                    vector=embedding,
                    payload={
                        "resume_id": resume_id,
                        "filename": filename,
                        "user_id": user_id,
                    },
                )
            ],
            wait=True,
        )

    def get_resume_vector(self, resume_id: str) -> list[float]:
        result = self.client.retrieve(
            collection_name=self.resume_profiles_collection,
            ids=[stable_uuid(resume_id)],
            with_vectors=True,
        )
        if not result:
            raise KeyError(f"Resume vector not found for {resume_id}")
        return list(result[0].vector or [])

    def index_resume_chunks(self, resume_id: str, filename: str, text: str) -> int:
        chunks = self.embedding_service.split_text(text)
        embeddings = self.embedding_service.embed_documents(chunks)
        points = [
            models.PointStruct(
                id=stable_uuid(f"{resume_id}:{index}"),
                vector=embedding,
                payload={
                    "resume_id": resume_id,
                    "filename": filename,
                    "chunk_index": index,
                    "text": chunk,
                },
            )
            for index, (chunk, embedding) in enumerate(zip(chunks, embeddings, strict=False))
        ]
        if points:
            self.client.upsert(
                collection_name=self.resume_chunks_collection,
                points=points,
                wait=True,
            )
        return len(points)

    def save_market_profiles(self, profiles: list[dict[str, Any]]) -> None:
        existing = self.client.count(
            collection_name=self.market_collection,
            exact=True,
        ).count
        if existing >= len(profiles):
            return

        documents = [
            f"{profile['title']}\n{profile['summary']}\nSkills: {', '.join(profile['skills'])}"
            for profile in profiles
        ]
        embeddings = self.embedding_service.embed_documents(documents)
        points = [
            models.PointStruct(
                id=stable_uuid(profile["id"]),
                vector=embedding,
                payload={
                    "profile_id": profile["id"],
                    "title": profile["title"],
                    "summary": profile["summary"],
                    "skills": profile["skills"],
                },
            )
            for profile, embedding in zip(profiles, embeddings, strict=False)
        ]
        if points:
            self.client.upsert(
                collection_name=self.market_collection,
                points=points,
                wait=True,
            )

    def query_market_profiles(self, text: str, limit: int = 3) -> list[dict[str, Any]]:
        query_vector = self.embedding_service.embed_query(text)
        if hasattr(self.client, "query_points"):
            response = self.client.query_points(
                collection_name=self.market_collection,
                query=query_vector,
                limit=limit,
                with_payload=True,
            )
            results = response.points
        else:
            results = self.client.search(
                collection_name=self.market_collection,
                query_vector=query_vector,
                limit=limit,
                with_payload=True,
            )
        return [
            {
                "metadata": item.payload or {},
                "score": round(float(item.score) * 100),
            }
            for item in results
        ]

    def _ensure_collection(self, name: str) -> None:
        existing = {collection.name for collection in self.client.get_collections().collections}
        if name in existing:
            return
        self.client.create_collection(
            collection_name=name,
            vectors_config=models.VectorParams(
                size=self.embedding_service.vector_size(),
                distance=models.Distance.COSINE,
            ),
        )

    def close(self) -> None:
        self.client.close()

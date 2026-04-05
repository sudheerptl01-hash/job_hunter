from __future__ import annotations

import json
import re
from pathlib import Path

from backend.app.db.vector_store import VectorStore
from backend.app.schemas import ComparisonMode, RoleMatch
from backend.app.services.embedding_service import EmbeddingService


class MarketService:
    def __init__(self, data_path: Path, vector_store: VectorStore, embedding_service: EmbeddingService) -> None:
        self.data_path = data_path
        self.vector_store = vector_store
        self.embedding_service = embedding_service
        self.profiles = json.loads(data_path.read_text(encoding="utf-8"))

    def seed_market_data(self) -> None:
        self.vector_store.save_market_profiles(self.profiles)

    def build_reference(
        self,
        comparison_mode: ComparisonMode,
        resume_text: str,
        resume_vector: list[float],
        job_description: str | None = None,
    ) -> tuple[str, str, list[RoleMatch]]:
        if comparison_mode == ComparisonMode.market:
            matches = self._market_matches(resume_text)
            label = matches[0].title if matches else "Market benchmark"
            context = "\n\n".join(
                f"{match.title}: {match.rationale}. Key skills: {', '.join(match.top_skills)}"
                for match in matches
            )
            return label, context, matches

        if not job_description:
            raise ValueError("A job description is required for this comparison.")

        match = self._job_description_match(resume_vector, job_description)
        return "Target job description", job_description, [match]

    def _market_matches(self, resume_text: str) -> list[RoleMatch]:
        matches = self.vector_store.query_market_profiles(resume_text, limit=3)
        return [
            RoleMatch(
                title=str(match["metadata"].get("title", "Role match")),
                score=max(0, min(100, int(match["score"]))),
                rationale=str(match["metadata"].get("summary", "")),
                top_skills=[
                    skill.strip()
                    for skill in match["metadata"].get("skills", [])
                    if isinstance(skill, str) and skill.strip()
                ],
            )
            for match in matches
        ]

    def _job_description_match(self, resume_vector: list[float], job_description: str) -> RoleMatch:
        jd_vector = self.embedding_service.embed_query(job_description)
        score = round(max(0.0, self.embedding_service.cosine_similarity(resume_vector, jd_vector)) * 100)
        return RoleMatch(
            title=self._infer_job_title(job_description),
            score=score,
            rationale="Alignment score based on how closely your resume matches this role's needs.",
            top_skills=self._extract_skills(job_description),
        )

    def _extract_skills(self, text: str) -> list[str]:
        vocabulary = sorted(
            {
                skill
                for profile in self.profiles
                for skill in profile["skills"]
            }
            | {
                "Python",
                "FastAPI",
                "Docker",
                "Kubernetes",
                "React",
                "Next.js",
                "TypeScript",
                "SQL",
                "Machine Learning",
                "LLMs",
                "Prompt Engineering",
                "RAG",
                "LangChain",
                "Cloud",
            }
        )
        normalized = text.lower()
        return [skill for skill in vocabulary if skill.lower() in normalized][:8]

    @staticmethod
    def _infer_job_title(job_description: str) -> str:
        first_line = job_description.strip().splitlines()[0][:90]
        match = re.search(r"(engineer|developer|scientist|manager|analyst|architect)", first_line, re.IGNORECASE)
        if match:
            return first_line.strip()
        return "Target job description"


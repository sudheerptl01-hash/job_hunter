from __future__ import annotations

import json
from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from langchain_core.messages import HumanMessage, SystemMessage

from backend.app.config import Settings
from backend.app.schemas import ComparisonMode, ResumeAnalysisResponse, RoleMatch, UsageSummary
from backend.app.services.provider_registry import ProviderRegistry
from backend.app.utils.prompt_loader import PromptLoader


class LLMService:
    def __init__(self, settings: Settings, prompt_loader: PromptLoader, providers: ProviderRegistry) -> None:
        self.settings = settings
        self.prompt_loader = prompt_loader
        self.providers = providers

    def analyze_resume(
        self,
        *,
        resume_id: str,
        resume_highlights: str,
        resume_text: str,
        comparison_mode: ComparisonMode,
        reference_label: str,
        reference_context: str,
        role_matches: list[RoleMatch],
        usage: UsageSummary,
    ) -> ResumeAnalysisResponse:
        llm = self.providers.build_chat_model()

        schema = {
            "comparison_summary": "2-3 sentence explanation of fit and interview readiness.",
            "extracted_skills": ["Skills already visible in the resume."],
            "strengths": ["Strong signals likely to help the candidate get shortlisted."],
            "missing_skills": ["Important gaps based on the chosen comparison mode."],
            "suggestions": ["Specific improvements that increase interview chances."],
            "resume_score": "Integer from 0 to 100.",
        }

        system_prompt = self.prompt_loader.load(
            "resume_analysis.txt",
            output_schema=json.dumps(schema),
            scoring_rubric=self.prompt_loader.load("scoring.txt"),
        )
        comparison_prompt = self.prompt_loader.load(
            "job_match.txt",
            comparison_mode=comparison_mode.value,
            reference_label=reference_label,
            reference_context=reference_context,
            role_matches=json.dumps([match.model_dump() for match in role_matches]),
        )
        user_prompt = (
            f"Resume highlights:\n{resume_highlights}\n\n"
            f"Resume text:\n{resume_text[: self.settings.max_resume_characters]}\n\n"
            f"{comparison_prompt}\n\n"
            "Return valid JSON only."
        )

        response = llm.invoke(
            [
                SystemMessage(content=system_prompt),
                HumanMessage(content=user_prompt),
            ]
        )
        payload = self._parse_json(response.content)

        return ResumeAnalysisResponse(
            analysis_id=uuid4().hex,
            resume_id=resume_id,
            comparison_mode=comparison_mode,
            reference_label=reference_label,
            resume_highlights=resume_highlights,
            comparison_summary=self._string_value(payload, "comparison_summary"),
            extracted_skills=self._list_value(payload, "extracted_skills"),
            strengths=self._list_value(payload, "strengths"),
            missing_skills=self._list_value(payload, "missing_skills"),
            suggestions=self._list_value(payload, "suggestions"),
            resume_score=self._score_value(payload.get("resume_score")),
            role_matches=role_matches,
            created_at=datetime.now(UTC).isoformat(),
            usage=usage,
            reused_insights=False,
        )

    @staticmethod
    def _parse_json(content: Any) -> dict[str, Any]:
        if isinstance(content, dict):
            return content
        if not isinstance(content, str):
            raise ValueError("Model response was not JSON serializable.")
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            start = content.find("{")
            end = content.rfind("}")
            if start == -1 or end == -1:
                raise
            return json.loads(content[start : end + 1])

    @staticmethod
    def _list_value(payload: dict[str, Any], key: str) -> list[str]:
        value = payload.get(key, [])
        if isinstance(value, list):
            return [str(item).strip() for item in value if str(item).strip()]
        return [item.strip() for item in str(value).split(",") if item.strip()]

    @staticmethod
    def _string_value(payload: dict[str, Any], key: str) -> str:
        return str(payload.get(key, "")).strip()

    @staticmethod
    def _score_value(value: Any) -> int:
        try:
            score = int(value)
        except (TypeError, ValueError):
            score = 0
        return max(0, min(100, score))


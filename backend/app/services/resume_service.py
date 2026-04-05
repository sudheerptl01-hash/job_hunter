from __future__ import annotations

from datetime import UTC, datetime

from fastapi import HTTPException, UploadFile, status
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from backend.app.config import Settings
from backend.app.db.models import Analysis, Resume, User, UserResume
from backend.app.db.vector_store import VectorStore
from backend.app.schemas import DashboardResponse, RecentAnalysis, ResumeAnalysisRequest, ResumeAnalysisResponse, UploadResumeResponse, UserTier
from backend.app.services.entitlements_service import EntitlementsService
from backend.app.services.llm_service import LLMService
from backend.app.services.market_service import MarketService
from backend.app.services.pdf_parser import PDFParserService
from backend.app.services.usage_service import UsageService
from backend.app.utils.hashing import sha256_bytes, sha256_text


class ResumeService:
    def __init__(
        self,
        *,
        settings: Settings,
        parser: PDFParserService,
        vector_store: VectorStore,
        llm_service: LLMService,
        market_service: MarketService,
        usage_service: UsageService,
        entitlements: EntitlementsService,
    ) -> None:
        self.settings = settings
        self.parser = parser
        self.vector_store = vector_store
        self.llm_service = llm_service
        self.market_service = market_service
        self.usage_service = usage_service
        self.entitlements = entitlements

    async def upload_resume(self, db: Session, upload_file: UploadFile, user: User) -> UploadResumeResponse:
        filename = upload_file.filename or "resume.pdf"
        payload = await upload_file.read()
        file_hash = sha256_bytes(payload)
        resume_id = file_hash

        resume = db.get(Resume, resume_id)
        reused_processing = resume is not None
        if not resume:
            parsed = self.parser.extract(payload, filename)
            storage_path = self.settings.upload_dir_obj / f"{resume_id}.pdf"
            self.parser.persist(storage_path, payload)
            chunk_count = self.vector_store.index_resume_chunks(resume_id, parsed.filename, parsed.text)
            self.vector_store.save_resume_profile(
                resume_id=resume_id,
                filename=parsed.filename,
                text=parsed.text,
                user_id=user.id,
            )
            resume = Resume(
                id=resume_id,
                file_hash=file_hash,
                filename=parsed.filename,
                text=parsed.text,
                resume_highlights=parsed.resume_highlights,
                page_count=parsed.page_count,
                chunk_count=chunk_count,
                storage_path=str(storage_path),
            )
            db.add(resume)
            db.commit()
            db.refresh(resume)

        self._ensure_ownership(db, user, resume)
        latest_analysis = self._latest_analysis_for_resume(db, user, resume.id)
        usage = self.usage_service.get_summary(db, user)
        return UploadResumeResponse(
            resume_id=resume.id,
            filename=resume.filename,
            page_count=resume.page_count,
            cached=reused_processing,
            resume_highlights=resume.resume_highlights,
            latest_analysis_id=latest_analysis.id if latest_analysis else None,
            usage=usage,
        )

    def analyze_resume(self, db: Session, payload: ResumeAnalysisRequest, user: User) -> ResumeAnalysisResponse:
        resume = self._authorized_resume(db, user, payload.resume_id)
        comparison_key = self._comparison_key(payload)
        existing = db.scalar(
            select(Analysis)
            .where(
                Analysis.user_id == user.id,
                Analysis.resume_id == resume.id,
                Analysis.comparison_key == comparison_key,
            )
            .order_by(desc(Analysis.created_at))
        )
        usage = self.usage_service.get_summary(db, user)
        if existing:
            return self._analysis_response(existing, usage, reused_insights=True)

        decision = self.usage_service.check_can_analyze(db, user)
        if not decision.allowed:
            raise HTTPException(
                status_code=status.HTTP_402_PAYMENT_REQUIRED,
                detail="Unlock unlimited analyses to keep improving your resume.",
            )

        try:
            resume_vector = self.vector_store.get_resume_vector(resume.id)
            reference_label, reference_context, role_matches = self.market_service.build_reference(
                payload.comparison_mode,
                resume.text,
                resume_vector,
                payload.job_description,
            )
            analysis = self.llm_service.analyze_resume(
                resume_id=resume.id,
                resume_highlights=resume.resume_highlights,
                resume_text=resume.text,
                comparison_mode=payload.comparison_mode,
                reference_label=reference_label,
                reference_context=reference_context,
                role_matches=role_matches,
                usage=decision.summary,
            )
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="We couldn’t finish your analysis right now. Please try again in a moment.",
            ) from exc

        usage = self.usage_service.record_analysis(db, user)
        record = Analysis(
            id=analysis.analysis_id,
            user_id=user.id,
            resume_id=resume.id,
            comparison_mode=analysis.comparison_mode.value,
            comparison_key=comparison_key,
            reference_label=analysis.reference_label,
            resume_highlights=analysis.resume_highlights,
            comparison_summary=analysis.comparison_summary,
            extracted_skills=analysis.extracted_skills,
            strengths=analysis.strengths,
            missing_skills=analysis.missing_skills,
            suggestions=analysis.suggestions,
            resume_score=analysis.resume_score,
            role_matches=[match.model_dump() for match in analysis.role_matches],
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        return self._analysis_response(record, usage, reused_insights=False)

    def get_analysis(self, db: Session, analysis_id: str, user: User) -> ResumeAnalysisResponse:
        record = db.scalar(
            select(Analysis).where(Analysis.id == analysis_id, Analysis.user_id == user.id)
        )
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found.")
        return self._analysis_response(record, self.usage_service.get_summary(db, user), reused_insights=False)

    def dashboard(self, db: Session, user: User) -> DashboardResponse:
        usage = self.usage_service.get_summary(db, user)
        analyses = db.scalars(
            select(Analysis)
            .where(Analysis.user_id == user.id)
            .order_by(desc(Analysis.created_at))
            .limit(6)
        ).all()
        return DashboardResponse(
            user=self._user_summary(user),
            usage=usage,
            recent_analyses=[
                RecentAnalysis(
                    analysis_id=analysis.id,
                    reference_label=analysis.reference_label,
                    comparison_mode=analysis.comparison_mode,
                    resume_score=analysis.resume_score,
                    created_at=analysis.created_at.isoformat(),
                )
                for analysis in analyses
            ],
            plans=self.entitlements.pricing_plans(),
            upgrade_message=self.entitlements.upgrade_message(usage, UserTier(user.tier)),
        )

    @staticmethod
    def _ensure_ownership(db: Session, user: User, resume: Resume) -> None:
        existing = db.scalar(
            select(UserResume).where(UserResume.user_id == user.id, UserResume.resume_id == resume.id)
        )
        if existing:
            existing.last_accessed_at = datetime.now(UTC)
            db.add(existing)
            db.commit()
            return
        db.add(UserResume(user_id=user.id, resume_id=resume.id))
        db.commit()

    @staticmethod
    def _authorized_resume(db: Session, user: User, resume_id: str) -> Resume:
        owns_resume = db.scalar(
            select(UserResume).where(UserResume.user_id == user.id, UserResume.resume_id == resume_id)
        )
        if not owns_resume:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")
        resume = db.get(Resume, resume_id)
        if not resume:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")
        return resume

    @staticmethod
    def _latest_analysis_for_resume(db: Session, user: User, resume_id: str) -> Analysis | None:
        return db.scalar(
            select(Analysis)
            .where(Analysis.user_id == user.id, Analysis.resume_id == resume_id)
            .order_by(desc(Analysis.created_at))
        )

    @staticmethod
    def _comparison_key(payload: ResumeAnalysisRequest) -> str:
        return sha256_text(
            f"{payload.resume_id}:{payload.comparison_mode.value}:{payload.job_description or 'market'}"
        )

    @staticmethod
    def _user_summary(user: User):
        from backend.app.schemas import UserSummary

        return UserSummary(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            tier=UserTier(user.tier),
        )

    @staticmethod
    def _analysis_response(record: Analysis, usage, reused_insights: bool) -> ResumeAnalysisResponse:
        from backend.app.schemas import RoleMatch

        return ResumeAnalysisResponse(
            analysis_id=record.id,
            resume_id=record.resume_id,
            comparison_mode=record.comparison_mode,
            reference_label=record.reference_label,
            resume_highlights=record.resume_highlights,
            comparison_summary=record.comparison_summary,
            extracted_skills=list(record.extracted_skills or []),
            strengths=list(record.strengths or []),
            missing_skills=list(record.missing_skills or []),
            suggestions=list(record.suggestions or []),
            resume_score=record.resume_score,
            role_matches=[RoleMatch(**match) for match in record.role_matches or []],
            created_at=record.created_at.isoformat(),
            reused_insights=reused_insights,
            usage=usage,
        )

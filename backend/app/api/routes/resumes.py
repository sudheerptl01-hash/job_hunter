from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from backend.app.api.dependencies import get_current_user, get_db, get_resume_service
from backend.app.db.models import User
from backend.app.schemas import ResumeAnalysisRequest, ResumeAnalysisResponse, UploadResumeResponse
from backend.app.services.resume_service import ResumeService

router = APIRouter(prefix="/resumes", tags=["resumes"])


@router.post("/upload", response_model=UploadResumeResponse)
async def upload_resume(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    service: ResumeService = Depends(get_resume_service),
) -> UploadResumeResponse:
    return await service.upload_resume(db, file, user)


@router.post("/analyze", response_model=ResumeAnalysisResponse)
def analyze_resume(
    payload: ResumeAnalysisRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    service: ResumeService = Depends(get_resume_service),
) -> ResumeAnalysisResponse:
    return service.analyze_resume(db, payload, user)


@router.get("/analyses/{analysis_id}", response_model=ResumeAnalysisResponse)
def get_analysis(
    analysis_id: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    service: ResumeService = Depends(get_resume_service),
) -> ResumeAnalysisResponse:
    return service.get_analysis(db, analysis_id, user)


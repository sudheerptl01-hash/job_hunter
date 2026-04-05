from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.app.api.dependencies import get_current_user, get_db, get_resume_service
from backend.app.db.models import User
from backend.app.schemas import DashboardResponse
from backend.app.services.resume_service import ResumeService

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    service: ResumeService = Depends(get_resume_service),
) -> DashboardResponse:
    return service.dashboard(db, user)


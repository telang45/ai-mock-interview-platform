from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_id
from app.schemas.comparison import EligibilityResponse, ComparisonRequest, ComparisonResponse
from app.services import comparison_service

router = APIRouter(prefix="/comparison", tags=["comparison"])

@router.get("/eligible", response_model=EligibilityResponse)
async def check_comparison_eligibility(
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    return await comparison_service.check_eligibility(
        db=db,
        user_id=current_user_id
    )

@router.post("", response_model=ComparisonResponse, status_code=status.HTTP_201_CREATED)
async def compare_two_sessions(
    request_data: ComparisonRequest,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    return await comparison_service.compare_sessions(
        db=db,
        user_id=current_user_id,
        session_id_a=request_data.session_id_a,
        session_id_b=request_data.session_id_b
    )

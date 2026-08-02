from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from datetime import date

from app.core.database import get_db
from app.core.deps import get_current_user_id
from app.schemas.history import HistoryListResponse, HistorySessionDetailResponse
from app.services import history_service

router = APIRouter(prefix="/history", tags=["history"])

@router.get("", response_model=HistoryListResponse)
async def get_history_list(
    domain: Optional[str] = Query(None, description="Filter sessions by domain"),
    start_date: Optional[date] = Query(None, description="Filter sessions started on or after this date (ISO format YYYY-MM-DD)"),
    end_date: Optional[date] = Query(None, description="Filter sessions started on or before this date (ISO format YYYY-MM-DD)"),
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    return await history_service.list_sessions(
        db=db,
        user_id=current_user_id,
        domain=domain,
        start_date=start_date,
        end_date=end_date
    )

@router.get("/{session_id}", response_model=HistorySessionDetailResponse)
async def get_history_detail(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    return await history_service.get_session_detail(
        db=db,
        user_id=current_user_id,
        session_id=session_id
    )

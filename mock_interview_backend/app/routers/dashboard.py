from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from datetime import date

from app.core.database import get_db
from app.core.deps import get_current_user_id
from app.schemas.dashboard import DashboardResponse
from app.services import dashboard_service

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

@router.get("", response_model=DashboardResponse)
async def get_dashboard(
    domain: Optional[str] = Query(None, description="Filter sessions by domain"),
    start_date: Optional[date] = Query(None, description="Filter sessions started on or after this date (ISO format YYYY-MM-DD)"),
    end_date: Optional[date] = Query(None, description="Filter sessions started on or before this date (ISO format YYYY-MM-DD)"),
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    return await dashboard_service.get_dashboard_data(
        db=db,
        user_id=current_user_id,
        domain=domain,
        start_date=start_date,
        end_date=end_date
    )

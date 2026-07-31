from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.core.deps import get_current_user_id
from app.models.session import Session
from app.schemas.answer import AnswerSubmitRequest, AnswerSubmitResponse
from app.services import scripted_flow_service

router = APIRouter(prefix="/sessions", tags=["answers"])

@router.post("/{session_id}/answers", response_model=AnswerSubmitResponse, status_code=status.HTTP_200_OK)
async def submit_answer(
    session_id: int,
    payload: AnswerSubmitRequest,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    # Verify session exists and belongs to current user
    stmt = select(Session).where(Session.id == session_id)
    res = await db.execute(stmt)
    session = res.scalars().first()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    if session.user_id != current_user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this session"
        )

    if session.mode == "live_adaptive":
        from app.services.live_flow_service import submit_live_answer
        return await submit_live_answer(
            db=db,
            session_id=session_id,
            payload=payload
        )

    return await scripted_flow_service.submit_scripted_answer(
        db=db,
        session_id=session_id,
        payload=payload
    )

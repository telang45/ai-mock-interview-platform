from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.core.deps import get_current_user_id
from app.models.session import Session
from app.schemas.session import SessionCreateRequest, SessionCreateResponse, NextQuestionResponse, SessionEndResponse
from app.services import session_service

router = APIRouter(prefix="/sessions", tags=["sessions"])

@router.post("", response_model=SessionCreateResponse, status_code=status.HTTP_201_CREATED)
async def create(
    data: SessionCreateRequest,
    db: AsyncSession = Depends(get_db),
    current_user_id: int = Depends(get_current_user_id)
):
    return await session_service.create_session(db=db, user_id=current_user_id, data=data)

@router.get("/{session_id}/next-question", response_model=NextQuestionResponse)
async def next_question(
    session_id: int,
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

    return await session_service.get_next_question(db=db, session_id=session_id)

@router.post("/{session_id}/end", response_model=SessionEndResponse)
async def end(
    session_id: int,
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
            detail="Not authorized to end this session"
        )

    return await session_service.end_session(db=db, session_id=session_id)

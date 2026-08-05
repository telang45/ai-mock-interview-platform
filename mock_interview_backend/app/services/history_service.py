from datetime import date
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, cast, Date
from app.models.session import Session
from app.models.session_question import SessionQuestion
from app.models.answer_analysis import AnswerAnalysis
from app.models.session_report import SessionReport

async def list_sessions(
    db: AsyncSession,
    user_id: int,
    domain: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> dict:
    # Filter completed sessions for this user
    stmt = select(Session).where(Session.user_id == user_id, Session.status == "completed")

    if domain is not None:
        stmt = stmt.where(Session.domain == domain)

    if start_date is not None:
        stmt = stmt.where(cast(Session.started_at, Date) >= start_date)

    if end_date is not None:
        stmt = stmt.where(cast(Session.started_at, Date) <= end_date)

    # Order by started_at descending (most recent first)
    stmt = stmt.order_by(Session.started_at.desc())

    res = await db.execute(stmt)
    sessions = res.scalars().all()

    session_list = []
    for s in sessions:
        session_list.append({
            "session_id": s.id,
            "mode": s.mode,
            "domain": s.domain,
            "started_at": s.started_at,
            "ended_at": s.ended_at,
            "status": s.status
        })

    return {"sessions": session_list}

async def get_session_detail(db: AsyncSession, user_id: int, session_id: int) -> dict:
    # Fetch session
    stmt = select(Session).where(Session.id == session_id)
    res = await db.execute(stmt)
    session = res.scalars().first()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    # Verify authorization
    if session.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this session"
        )

    # If session is still in progress, auto-complete it and generate report on demand
    if session.status != "completed":
        from datetime import datetime, timezone
        from app.services.report_service import generate_session_report
        session.status = "completed"
        session.ended_at = datetime.now(timezone.utc)
        await generate_session_report(db, session_id)
        await db.commit()

    # Fetch questions
    stmt_q = select(SessionQuestion).where(
        SessionQuestion.session_id == session_id
    ).order_by(SessionQuestion.question_order.asc())
    res_q = await db.execute(stmt_q)
    questions = res_q.scalars().all()

    # Fetch answer analyses
    stmt_a = select(AnswerAnalysis).where(AnswerAnalysis.session_id == session_id)
    res_a = await db.execute(stmt_a)
    analyses = res_a.scalars().all()
    analysis_map = {ans.session_question_id: ans for ans in analyses}

    # Fetch session report
    stmt_r = select(SessionReport).where(SessionReport.session_id == session_id)
    res_r = await db.execute(stmt_r)
    report = res_r.scalars().first()

    questions_detail = []
    for q in questions:
        ans = analysis_map.get(q.id)
        ans_detail = None
        if ans:
            ans_detail = {
                "id": ans.id,
                "session_question_id": ans.session_question_id,
                "filler_words": ans.filler_words,
                "pace_wpm": float(ans.pace_wpm) if ans.pace_wpm is not None else None,
                "pause_count": ans.pause_count,
                "long_pause_seconds": float(ans.long_pause_seconds) if ans.long_pause_seconds is not None else None,
                "repeated_words": ans.repeated_words,
                "inappropriate_words": ans.inappropriate_words,
                "facial_expression": ans.facial_expression,
                "delivery_feedback": ans.delivery_feedback,
                "content_feedback": ans.content_feedback,
                "answered_at": ans.answered_at
            }
        questions_detail.append({
            "id": q.id,
            "question_order": q.question_order,
            "question_text": q.question_text,
            "source": q.source,
            "analysis": ans_detail
        })

    report_detail = None
    if report:
        report_detail = {
            "id": report.id,
            "session_id": report.session_id,
            "avg_pace_wpm": float(report.avg_pace_wpm) if report.avg_pace_wpm is not None else None,
            "total_filler_count": report.total_filler_count,
            "avg_confidence_score": float(report.avg_confidence_score) if report.avg_confidence_score is not None else None,
            "total_pause_count": report.total_pause_count,
            "metrics_breakdown": report.metrics_breakdown,
            "summary_text": report.summary_text,
            "generated_at": report.generated_at
        }

    return {
        "session_id": session.id,
        "mode": session.mode,
        "domain": session.domain,
        "status": session.status,
        "started_at": session.started_at,
        "ended_at": session.ended_at,
        "questions": questions_detail,
        "report": report_detail
    }

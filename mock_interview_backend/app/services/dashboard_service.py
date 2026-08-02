from datetime import date
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, cast, Date
from app.models.session import Session
from app.models.session_report import SessionReport

async def get_dashboard_data(
    db: AsyncSession,
    user_id: int,
    domain: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> dict:
    # Join session_reports with sessions on session_id
    stmt = (
        select(SessionReport, Session)
        .join(Session, SessionReport.session_id == Session.id)
        .where(Session.user_id == user_id)
    )

    if domain is not None:
        stmt = stmt.where(Session.domain == domain)

    if start_date is not None:
        stmt = stmt.where(cast(Session.started_at, Date) >= start_date)

    if end_date is not None:
        stmt = stmt.where(cast(Session.started_at, Date) <= end_date)

    # Order by session started_at ascending
    stmt = stmt.order_by(Session.started_at.asc())

    res = await db.execute(stmt)
    results = res.all()

    confidence_trend = []
    filler_trend = []
    pace_trend = []

    for report, session in results:
        # All dates should be in ISO format
        session_date = session.started_at.isoformat()

        confidence_trend.append({
            "session_id": report.session_id,
            "date": session_date,
            "avg_confidence": float(report.avg_confidence_score) if report.avg_confidence_score is not None else None
        })

        filler_trend.append({
            "session_id": report.session_id,
            "date": session_date,
            "total_fillers": report.total_filler_count
        })

        pace_trend.append({
            "session_id": report.session_id,
            "date": session_date,
            "avg_pace": float(report.avg_pace_wpm) if report.avg_pace_wpm is not None else None
        })

    return {
        "confidence_trend": confidence_trend,
        "filler_trend": filler_trend,
        "pace_trend": pace_trend
    }

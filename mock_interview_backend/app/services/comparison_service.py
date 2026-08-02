from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.models.session import Session
from app.models.session_report import SessionReport
from app.models.session_comparison import SessionComparison
from app.llm import llm_service

async def check_eligibility(db: AsyncSession, user_id: int) -> dict:
    stmt = select(func.count(Session.id)).where(
        Session.user_id == user_id,
        Session.status == "completed"
    )
    res = await db.execute(stmt)
    completed_session_count = res.scalar() or 0
    
    return {
        "eligible": completed_session_count >= 2,
        "completed_session_count": completed_session_count
    }

async def compare_sessions(
    db: AsyncSession,
    user_id: int,
    session_id_a: int,
    session_id_b: int
) -> dict:
    # 1. Check eligibility
    eligibility = await check_eligibility(db, user_id)
    if not eligibility["eligible"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"User is not eligible for comparison. Has {eligibility['completed_session_count']} completed sessions, but needs at least 2."
        )

    # 2. Fetch both sessions
    stmt_a = select(Session).where(Session.id == session_id_a)
    res_a = await db.execute(stmt_a)
    session_a = res_a.scalars().first()

    stmt_b = select(Session).where(Session.id == session_id_b)
    res_b = await db.execute(stmt_b)
    session_b = res_b.scalars().first()

    # Verify presence and ownership
    if not session_a or not session_b:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to compare these sessions"
        )

    if session_a.user_id != user_id or session_b.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to compare these sessions"
        )

    # Verify both sessions are completed
    if session_a.status != "completed" or session_b.status != "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="One or both sessions are not completed"
        )

    # 3. Fetch reports for both sessions
    stmt_ra = select(SessionReport).where(SessionReport.session_id == session_id_a)
    res_ra = await db.execute(stmt_ra)
    report_a = res_ra.scalars().first()

    stmt_rb = select(SessionReport).where(SessionReport.session_id == session_id_b)
    res_rb = await db.execute(stmt_rb)
    report_b = res_rb.scalars().first()

    if not report_a or not report_b:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Session report is missing for one or both sessions"
        )

    # 4. Extract metrics for comparison
    def build_metrics_dict(report: SessionReport) -> dict:
        return {
            "avg_pace_wpm": float(report.avg_pace_wpm) if report.avg_pace_wpm is not None else None,
            "total_filler_count": report.total_filler_count,
            "avg_confidence_score": float(report.avg_confidence_score) if report.avg_confidence_score is not None else None,
            "total_pause_count": report.total_pause_count,
            "summary_text": report.summary_text,
            "metrics_breakdown": report.metrics_breakdown
        }

    metrics_a = build_metrics_dict(report_a)
    metrics_b = build_metrics_dict(report_b)

    # 5. Call LLM to generate comparison insight
    # Pass smaller metrics dictionary for the prompt (excluding metrics_breakdown if too verbose, or keep it. Let's exclude for comparison prompt to save LLM context unless useful)
    prompt_metrics_a = {k: v for k, v in metrics_a.items() if k != "metrics_breakdown"}
    prompt_metrics_b = {k: v for k, v in metrics_b.items() if k != "metrics_breakdown"}
    
    llm_insight = await llm_service.generate_comparison_insight(prompt_metrics_a, prompt_metrics_b)

    # 6. Save row in session_comparisons table
    comparison = SessionComparison(
        user_id=user_id,
        session_id_a=session_id_a,
        session_id_b=session_id_b,
        llm_insight=llm_insight
    )
    db.add(comparison)
    await db.commit()
    await db.refresh(comparison)

    return {
        "comparison_id": comparison.id,
        "session_a_metrics": metrics_a,
        "session_b_metrics": metrics_b,
        "llm_insight": llm_insight
    }

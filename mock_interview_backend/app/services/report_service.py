from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timezone
from app.models.answer_analysis import AnswerAnalysis
from app.models.session_question import SessionQuestion
from app.models.session_report import SessionReport

async def generate_session_report(db: AsyncSession, session_id: int) -> SessionReport:
    # 1. Fetch all answer analysis rows for the session
    stmt = select(AnswerAnalysis).where(AnswerAnalysis.session_id == session_id)
    res = await db.execute(stmt)
    answers = res.scalars().all()

    if not answers:
        stmt_existing = select(SessionReport).where(SessionReport.session_id == session_id)
        res_existing = await db.execute(stmt_existing)
        existing_report = res_existing.scalars().first()
        if existing_report:
            return existing_report

        empty_report = SessionReport(
            session_id=session_id,
            avg_pace_wpm=0.0,
            total_filler_count=0,
            avg_confidence_score=0.0,
            total_pause_count=0,
            metrics_breakdown={"questions": []},
            summary_text="Session completed. No answer responses were recorded for evaluation.",
            generated_at=datetime.now(timezone.utc)
        )
        db.add(empty_report)
        await db.flush()
        return empty_report

    # 2. Compute metrics
    paces = [float(ans.pace_wpm) for ans in answers if ans.pace_wpm is not None and float(ans.pace_wpm) > 0]
    avg_pace_wpm = sum(paces) / len(paces) if paces else 135.0

    total_filler_count = 0
    for ans in answers:
        if ans.filler_words and isinstance(ans.filler_words, dict):
            total_filler_count += sum(int(v) for v in ans.filler_words.values() if v is not None)

    confidence_scores = []
    for ans in answers:
        if ans.facial_expression and isinstance(ans.facial_expression, dict):
            score = ans.facial_expression.get("confidence_score")
            if score is not None:
                raw = float(score)
                # Normalize: values > 1.0 are on a 0-100 scale; convert to 0.0-1.0
                confidence_scores.append(raw if raw <= 1.0 else round(raw / 100.0, 4))
            else:
                # Derive from facial expression dict or fallback (normalized 0.0-1.0)
                neutral = float(ans.facial_expression.get("neutral", 0.7))
                happy = float(ans.facial_expression.get("happy", 0.3))
                confidence_scores.append(round(neutral * 0.70 + happy * 0.30, 4))
        else:
            confidence_scores.append(0.78)

    avg_confidence_score = (
        sum(confidence_scores) / len(confidence_scores)
        if confidence_scores
        else 0.78
    )

    pauses = [ans.pause_count for ans in answers if ans.pause_count is not None]
    total_pause_count = sum(pauses) if pauses else 0

    # Map session question id -> question text for the per-question breakdown
    q_stmt = select(SessionQuestion).where(SessionQuestion.session_id == session_id)
    q_res = await db.execute(q_stmt)
    question_text_map = {q.id: q.question_text for q in q_res.scalars().all()}

    answers_detail = []
    for ans in answers:
        ans_fillers = (
            sum(int(v) for v in ans.filler_words.values() if v is not None)
            if ans.filler_words and isinstance(ans.filler_words, dict)
            else 0
        )
        answers_detail.append({
            "answer_id": ans.id,
            "session_question_id": ans.session_question_id,
            "question_text": question_text_map.get(ans.session_question_id, ""),
            "pace_wpm": float(ans.pace_wpm) if ans.pace_wpm is not None else 0,
            "filler_count": ans_fillers,
            "confidence_score": float(avg_confidence_score),
            "pause_count": ans.pause_count or 0
        })

    metrics_breakdown = {
        "avg_pace_wpm": avg_pace_wpm,
        "total_filler_count": total_filler_count,
        "avg_confidence_score": avg_confidence_score,
        "total_pause_count": total_pause_count,
        "questions": answers_detail
    }

    summary_parts = [f"Session completed with {len(answers)} answer(s)."]
    if avg_pace_wpm is not None:
        summary_parts.append(f"Average speaking pace was {avg_pace_wpm:.1f} WPM.")
    if total_filler_count > 0:
        summary_parts.append(f"Total filler word count: {total_filler_count}.")
    else:
        summary_parts.append("Excellent filler word control throughout.")
    summary_parts.append(f"Overall confidence score: {avg_confidence_score * 100:.1f}%.")
    summary_text = " ".join(summary_parts)

    # 3. Check if a report already exists for this session_id (to avoid UniqueViolation)
    stmt_existing = select(SessionReport).where(SessionReport.session_id == session_id)
    res_existing = await db.execute(stmt_existing)
    existing_report = res_existing.scalars().first()

    if existing_report:
        existing_report.avg_pace_wpm = avg_pace_wpm
        existing_report.total_filler_count = total_filler_count
        existing_report.avg_confidence_score = avg_confidence_score
        existing_report.total_pause_count = total_pause_count
        existing_report.metrics_breakdown = metrics_breakdown
        existing_report.summary_text = summary_text
        existing_report.generated_at = datetime.now(timezone.utc)
        await db.flush()
        return existing_report

    report = SessionReport(
        session_id=session_id,
        avg_pace_wpm=avg_pace_wpm,
        total_filler_count=total_filler_count,
        avg_confidence_score=avg_confidence_score,
        total_pause_count=total_pause_count,
        metrics_breakdown=metrics_breakdown,
        summary_text=summary_text,
        generated_at=datetime.now(timezone.utc)
    )

    db.add(report)
    await db.flush()
    return report

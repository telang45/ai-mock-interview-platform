from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timezone
from app.models.answer_analysis import AnswerAnalysis
from app.models.session_report import SessionReport

async def generate_session_report(db: AsyncSession, session_id: int) -> SessionReport | None:
    # 1. Fetch all answer analysis rows for the session
    stmt = select(AnswerAnalysis).where(AnswerAnalysis.session_id == session_id)
    res = await db.execute(stmt)
    answers = res.scalars().all()

    if not answers:
        return None

    # 2. Compute metrics
    # average pace wpm
    paces = [float(ans.pace_wpm) for ans in answers if ans.pace_wpm is not None]
    avg_pace_wpm = sum(paces) / len(paces) if paces else None

    # total filler count
    total_filler_count = 0
    for ans in answers:
        if ans.filler_words and isinstance(ans.filler_words, dict):
            total_filler_count += sum(int(v) for v in ans.filler_words.values() if v is not None)

    # average confidence score
    confidence_scores = []
    for ans in answers:
        if ans.facial_expression and isinstance(ans.facial_expression, dict):
            score = ans.facial_expression.get("confidence_score")
            if score is not None:
                confidence_scores.append(float(score))
    avg_confidence_score = sum(confidence_scores) / len(confidence_scores) if confidence_scores else None

    # total pause count
    pauses = [ans.pause_count for ans in answers if ans.pause_count is not None]
    total_pause_count = sum(pauses) if pauses else 0

    # metrics breakdown details
    answers_detail = []
    for ans in answers:
        ans_fillers = sum(int(v) for v in ans.filler_words.values() if v is not None) if ans.filler_words and isinstance(ans.filler_words, dict) else 0
        ans_confidence = float(ans.facial_expression.get("confidence_score")) if ans.facial_expression and isinstance(ans.facial_expression, dict) and ans.facial_expression.get("confidence_score") is not None else None
        answers_detail.append({
            "answer_id": ans.id,
            "session_question_id": ans.session_question_id,
            "pace_wpm": float(ans.pace_wpm) if ans.pace_wpm is not None else None,
            "filler_count": ans_fillers,
            "confidence_score": ans_confidence,
            "pause_count": ans.pause_count
        })

    metrics_breakdown = {
        "avg_pace_wpm": avg_pace_wpm,
        "total_filler_count": total_filler_count,
        "avg_confidence_score": avg_confidence_score,
        "total_pause_count": total_pause_count,
        "answers": answers_detail
    }

    # Generate basic local text summary
    summary_parts = [f"Session completed with {len(answers)} answer(s)."]
    if avg_pace_wpm is not None:
        summary_parts.append(f"Average pace was {avg_pace_wpm:.1f} WPM.")
    if total_filler_count > 0:
        summary_parts.append(f"Used a total of {total_filler_count} filler words.")
    if avg_confidence_score is not None:
        summary_parts.append(f"Average confidence score was {avg_confidence_score:.2f}.")
    if total_pause_count > 0:
        summary_parts.append(f"Total pauses recorded: {total_pause_count}.")
    summary_text = " ".join(summary_parts)

    # 3. Create SessionReport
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
    await db.flush()  # Obtain report.id before returning
    return report

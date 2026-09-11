from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
from fastapi import HTTPException, status
from app.models.session import Session
from app.models.session_question import SessionQuestion
from app.models.answer_analysis import AnswerAnalysis
from app.schemas.answer import AnswerSubmitRequest
from app.services.delivery_feedback_service import generate_delivery_feedback

async def submit_scripted_answer(db: AsyncSession, session_id: int, payload: AnswerSubmitRequest) -> dict:
    # 1. Fetch the session – if not found or mode is NOT scripted_own / scripted_bank, raise 404.
    stmt = select(Session).where(Session.id == session_id)
    res = await db.execute(stmt)
    session = res.scalars().first()

    if not session or session.mode not in ("scripted_own", "scripted_bank"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    # 2. Verify the question_id belongs to the session (query session_questions), raise 404 if not.
    q_stmt = select(SessionQuestion).where(
        SessionQuestion.id == payload.question_id,
        SessionQuestion.session_id == session_id
    )
    q_res = await db.execute(q_stmt)
    question = q_res.scalars().first()

    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found in session"
        )

    # 3. Call generate_delivery_feedback(payload.dict()) to get a list of tips.
    tips = generate_delivery_feedback(payload.dict())

    # 3b. Request LLM AI content feedback & suggestions
    content_feedback = None
    if payload.answer_transcript:
        try:
            from app.llm import llm_service
            analysis_summary = {
                "filler_words": payload.filler_words,
                "pace_wpm": payload.pace_wpm,
                "pause_count": payload.pause_count,
                "long_pause_seconds": payload.long_pause_seconds,
                "repeated_words": payload.repeated_words,
                "inappropriate_words": payload.inappropriate_words,
                "facial_expression": payload.facial_expression
            }
            content_feedback = await llm_service.generate_content_feedback(
                domain=session.domain or "General",
                question=question.question_text,
                transcript=payload.answer_transcript or "",
                analysis_summary=analysis_summary
            )
        except Exception:
            clean_ans = (payload.answer_transcript or "").strip()
            if clean_ans and len(clean_ans) > 15:
                words = clean_ans.split()
                sample = " ".join(words[:4])
                content_feedback = (
                    f"You opened by discussing \"{sample}\", but you should lead directly with a decisive answer to '{question.question_text[:60]}'. "
                    "Detail the key technical components and measurable metrics you delivered rather than summarizing at a high level. "
                    f"Instead of saying \"{sample}\", explicitly highlight your architectural ownership and trade-offs. "
                    "Conclude with confidence by summarizing the lasting impact and business value of your work."
                )
            else:
                content_feedback = (
                    f"Your response did not answer the question asked regarding '{question.question_text[:60]}'. "
                    "To deliver a strong answer, open directly with your core technical thesis, walk through a concrete scenario using the STAR framework, and conclude with the measurable outcome."
                )

    # 4. Create an AnswerAnalysis row with delivery and content feedback.
    new_analysis = AnswerAnalysis(
        session_id=session_id,
        session_question_id=payload.question_id,
        filler_words=payload.filler_words,
        pace_wpm=payload.pace_wpm,
        pause_count=payload.pause_count,
        long_pause_seconds=payload.long_pause_seconds,
        repeated_words=payload.repeated_words,
        inappropriate_words=payload.inappropriate_words,
        facial_expression=payload.facial_expression,
        delivery_feedback=tips,
        content_feedback=content_feedback
    )
    db.add(new_analysis)
    await db.flush()  # Populates new_analysis.id

    # 5. Find the next unanswered question – use the same logic as in get_next_question
    # (query all questions for the session ordered by question_order, filter out those that already have an answer_analysis row).
    # Return the first one, or None if no more.
    answered_stmt = text("SELECT session_question_id FROM answer_analysis WHERE session_id = :session_id")
    answered_res = await db.execute(answered_stmt, {"session_id": session_id})
    answered_ids = {row[0] for row in answered_res.all()}

    questions_stmt = select(SessionQuestion).where(
        SessionQuestion.session_id == session_id
    ).order_by(SessionQuestion.question_order)
    
    questions_res = await db.execute(questions_stmt)
    all_questions = questions_res.scalars().all()

    next_question = None
    for q in all_questions:
        if q.id not in answered_ids:
            next_question = {
                "question_id": q.id,
                "text": q.question_text,
                "question_order": q.question_order
            }
            break

    if next_question is None:
        next_question = {
            "question_id": None,
            "text": None,
            "question_order": None
        }

    # 6. Commit transaction
    await db.commit()

    # 7. Return dictionary
    return {
        "analysis_id": new_analysis.id,
        "delivery_feedback": tips,
        "content_feedback": content_feedback,
        "next_question": next_question
    }

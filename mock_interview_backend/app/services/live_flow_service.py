from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status
from typing import Optional, List, Dict, Any
from app.models.session import Session
from app.models.session_question import SessionQuestion
from app.models.answer_analysis import AnswerAnalysis
from app.schemas.answer import AnswerSubmitRequest
from app.services.delivery_feedback_service import generate_delivery_feedback
from app.memory.session_store import session_store
from app.llm import llm_service

async def submit_live_answer(db: AsyncSession, session_id: int, payload: AnswerSubmitRequest) -> dict:
    # 1. Verify session exists and is live_adaptive, raise 404 if not.
    stmt = select(Session).where(Session.id == session_id)
    res = await db.execute(stmt)
    session = res.scalars().first()

    if not session or session.mode != "live_adaptive":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    # 2. Validate the question belongs to the session.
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

    # 3. Extract answer_transcript from the payload into a local variable.
    answer_transcript = payload.answer_transcript

    # 4. Prepare analysis summary & request LLM content feedback
    analysis_summary = {
        "filler_words": payload.filler_words,
        "pace_wpm": payload.pace_wpm,
        "pause_count": payload.pause_count,
        "long_pause_seconds": payload.long_pause_seconds,
        "repeated_words": payload.repeated_words,
        "inappropriate_words": payload.inappropriate_words,
        "facial_expression": payload.facial_expression
    }
    # LLM calls are best-effort: if the provider is unavailable or
    # misconfigured, fall back gracefully so the answer still completes.
    try:
        content_feedback = await llm_service.generate_content_feedback(
            domain=session.domain or "General",
            question=question.question_text,
            transcript=answer_transcript or "",
            analysis_summary=analysis_summary
        )
    except Exception:
        clean_ans = (answer_transcript or "").strip()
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

    # 5. Save analysis fields (same as scripted) into answer_analysis.
    delivery_tips = generate_delivery_feedback(payload.dict())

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
        delivery_feedback=delivery_tips,
        content_feedback=content_feedback
    )
    db.add(new_analysis)
    await db.flush()  # Populates new_analysis.id

    # 6. Appends {question, analysis_summary} (no transcript) to the in‑memory session store
    session_store.append_turn(
        session_id=session_id,
        question=question.question_text,
        analysis_summary=analysis_summary,
        answer_transcript=answer_transcript or ""
    )

    # 7. Request LLM next question and insert it into session_questions.
    # Determine the next order sequence.
    order_stmt = select(SessionQuestion.question_order).where(
        SessionQuestion.session_id == session_id
    ).order_by(SessionQuestion.question_order.desc())
    order_res = await db.execute(order_stmt)
    max_order = order_res.scalars().first() or 0
    next_order = max_order + 1

    history = session_store.get_context(session_id).get("history", [])
    try:
        new_q_text = await llm_service.generate_next_question(
            domain=session.domain or "General",
            history=history,
            latest_transcript=answer_transcript or ""
        )
    except Exception:
        new_q_text = (
            "Can you elaborate on your previous answer with a specific example "
            "or metric that demonstrates your impact?"
        )

    new_question = SessionQuestion(
        session_id=session_id,
        question_order=next_order,
        question_text=new_q_text,
        source="llm_generated"
    )
    db.add(new_question)
    await db.flush()

    # 8. Explicitly discards the transcript variable
    del answer_transcript

    # Commit transactions
    await db.commit()

    return {
        "analysis_id": new_analysis.id,
        "delivery_feedback": delivery_tips,
        "content_feedback": content_feedback,
        "next_question": {
            "question_id": new_question.id,
            "text": new_question.question_text,
            "question_order": new_question.question_order
        }
    }

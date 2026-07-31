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

def stub_content_feedback(transcript: Optional[str]) -> dict:
    return {
        "what_to_say_more": "Mention more concrete examples and quantitative metrics to back up your achievements.",
        "what_to_avoid": "Avoid vague generalities and overly casual phrasing.",
        "structural_tip": "Structure your response using the STAR method (Situation, Task, Action, Result) to improve clarity."
    }

def stub_next_question(domain: Optional[str], history: List[dict]) -> str:
    # A simple context-aware sounding next question
    num_answered = len(history)
    return f"Based on your previous answer in the {domain or 'General'} domain, can you describe how you managed the scope and timeline for this system (Turn {num_answered + 1})?"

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

    # 4. Calls stub functions to simulate LLM responses
    content_feedback_dict = stub_content_feedback(answer_transcript)

    # 5. Save analysis fields (same as scripted) into answer_analysis. Sets content_feedback to the stub feedback dict.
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
        content_feedback=content_feedback_dict
    )
    db.add(new_analysis)
    await db.flush()  # Populates new_analysis.id

    # 6. Appends {question, analysis_summary} (no transcript) to the in‑memory session store
    analysis_summary = {
        "filler_words": payload.filler_words,
        "pace_wpm": payload.pace_wpm,
        "pause_count": payload.pause_count,
        "long_pause_seconds": payload.long_pause_seconds,
        "repeated_words": payload.repeated_words,
        "inappropriate_words": payload.inappropriate_words,
        "facial_expression": payload.facial_expression
    }
    session_store.append_turn(
        session_id=session_id,
        question=question.question_text,
        analysis_summary=analysis_summary
    )

    # 7. Inserts the new follow‑up question (from the stub) into session_questions.
    # Determine the next order sequence.
    order_stmt = select(SessionQuestion.question_order).where(
        SessionQuestion.session_id == session_id
    ).order_by(SessionQuestion.question_order.desc())
    order_res = await db.execute(order_stmt)
    max_order = order_res.scalars().first() or 0
    next_order = max_order + 1

    history = session_store.get_context(session_id).get("history", [])
    new_q_text = stub_next_question(session.domain, history)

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
        "content_feedback": content_feedback_dict,
        "next_question": {
            "question_id": new_question.id,
            "text": new_question.question_text,
            "question_order": new_question.question_order
        }
    }

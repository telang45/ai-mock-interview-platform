from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, text
from fastapi import HTTPException, status
from datetime import datetime, timezone
from app.models.session import Session
from app.models.session_question import SessionQuestion
from app.schemas.session import SessionCreateRequest
from app.llm.llm_service import generate_question_bank
from app.services.report_service import generate_session_report

async def create_session(db: AsyncSession, user_id: int, data: SessionCreateRequest) -> dict:
    # 1. Create a new session row
    new_session = Session(
        user_id=user_id,
        mode=data.mode,
        domain=data.domain,
        status="in_progress"
    )
    db.add(new_session)
    await db.flush()  # Obtain the generated session ID

    questions_to_insert = []
    
    # 2. Insert questions based on mode
    if data.mode == "scripted_own":
        for idx, q_text in enumerate(data.questions, start=1):
            questions_to_insert.append(
                SessionQuestion(
                    session_id=new_session.id,
                    question_order=idx,
                    question_text=q_text,
                    source="user_provided"
                )
            )
    elif data.mode == "scripted_bank":
        # Call generate_question_bank and insert each returned question
        questions = await generate_question_bank(data.domain, data.question_count)
        for idx, q_text in enumerate(questions, start=1):
            questions_to_insert.append(
                SessionQuestion(
                    session_id=new_session.id,
                    question_order=idx,
                    question_text=q_text,
                    source="llm_generated"
                )
            )
    elif data.mode == "live_adaptive":
        questions_to_insert.append(
            SessionQuestion(
                session_id=new_session.id,
                question_order=1,
                question_text="Tell me about yourself.",
                source="llm_generated"
            )
        )

    for q in questions_to_insert:
        db.add(q)
        
    await db.commit()
    await db.refresh(new_session)

    if data.mode == "live_adaptive":
        from app.memory.session_store import session_store
        import logging
        try:
            session_store.init_session(new_session.id, new_session.domain, "Tell me about yourself.")
        except Exception as e:
            logging.getLogger("app.sessions").error(
                f"Failed to initialize live session store for session {new_session.id}: {e}"
            )

    # 3. Build the response depending on mode
    if data.mode == "scripted_bank":
        # Return the full question bank so the user can study it first
        stmt = select(SessionQuestion).where(
            SessionQuestion.session_id == new_session.id
        ).order_by(SessionQuestion.question_order)
        res = await db.execute(stmt)
        all_questions = res.scalars().all()
        question_bank = [
            {
                "question_id": q.id,
                "text": q.question_text,
                "order": q.question_order
            }
            for q in all_questions
        ]
        first_q = question_bank[0] if question_bank else None
        return {
            "session_id": new_session.id,
            "mode": new_session.mode,
            "domain": new_session.domain,
            "status": new_session.status,
            "question_bank": question_bank,
            "first_question": {
                "question_id": first_q["question_id"] if first_q else None,
                "text": first_q["text"] if first_q else None
            }
        }

    # For scripted_own and live_adaptive: just return the first question
    stmt = select(SessionQuestion).where(
        SessionQuestion.session_id == new_session.id,
        SessionQuestion.question_order == 1
    )
    res = await db.execute(stmt)
    first_q = res.scalars().first()

    return {
        "session_id": new_session.id,
        "mode": new_session.mode,
        "domain": new_session.domain,
        "status": new_session.status,
        "first_question": {
            "question_id": first_q.id if first_q else None,
            "text": first_q.question_text if first_q else None
        }
    }

async def get_next_question(db: AsyncSession, session_id: int) -> dict:
    # 1. Verify session existence
    session_stmt = select(Session).where(Session.id == session_id)
    session_res = await db.execute(session_stmt)
    session = session_res.scalars().first()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    # 2. Get IDs of all answered questions from answer_analysis table via raw SQL
    answered_stmt = text("SELECT session_question_id FROM answer_analysis WHERE session_id = :session_id")
    answered_res = await db.execute(answered_stmt, {"session_id": session_id})
    answered_ids = {row[0] for row in answered_res.all()}

    # 3. Retrieve all questions for this session ordered by question_order
    questions_stmt = select(SessionQuestion).where(
        SessionQuestion.session_id == session_id
    ).order_by(SessionQuestion.question_order)
    
    questions_res = await db.execute(questions_stmt)
    all_questions = questions_res.scalars().all()

    # 4. Find the first unanswered question
    for q in all_questions:
        if q.id not in answered_ids:
            return {
                "question_id": q.id,
                "text": q.question_text,
                "question_order": q.question_order,
                "message": None
            }

    # 5. No unanswered questions found
    return {
        "question_id": None,
        "text": None,
        "question_order": None,
        "message": "No more questions. Ready to end session."
    }

async def end_session(db: AsyncSession, session_id: int) -> dict:
    # 1. Verify session existence
    session_stmt = select(Session).where(Session.id == session_id)
    session_res = await db.execute(session_stmt)
    session = session_res.scalars().first()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    # 2. End session and update status
    session.status = "completed"
    session.ended_at = datetime.now(timezone.utc)
    
    report = await generate_session_report(db, session_id)
    
    await db.commit()
    
    return {
        "session_id": session.id,
        "status": session.status,
        "report": report
    }
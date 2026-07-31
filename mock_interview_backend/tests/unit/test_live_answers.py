import pytest
from httpx import AsyncClient
from app.main import app
from app.core.database import SessionLocal, engine
from sqlalchemy import delete, select
from app.models.user import User
from app.models.session import Session
from app.models.session_question import SessionQuestion
from app.models.answer_analysis import AnswerAnalysis
from app.memory.session_store import session_store

TEST_EMAIL_A = "user_a_live_test@example.com"
TEST_EMAIL_B = "user_b_live_test@example.com"
TEST_PASSWORD = "testpassword123"

@pytest.fixture
def anyio_backend():
    return "asyncio"

@pytest.fixture(autouse=True)
async def cleanup(anyio_backend):
    async with SessionLocal() as db:
        await db.execute(delete(User).where(User.email.in_([TEST_EMAIL_A, TEST_EMAIL_B])))
        await db.commit()
    yield
    async with SessionLocal() as db:
        await db.execute(delete(User).where(User.email.in_([TEST_EMAIL_A, TEST_EMAIL_B])))
        await db.commit()
    await engine.dispose()

@pytest.mark.anyio
async def test_live_adaptive_flow():
    # 1. Setup users
    async with SessionLocal() as db:
        user_a = User(email=TEST_EMAIL_A, password=TEST_PASSWORD, name="User A")
        user_b = User(email=TEST_EMAIL_B, password=TEST_PASSWORD, name="User B")
        db.add(user_a)
        db.add(user_b)
        await db.commit()
        await db.refresh(user_a)
        await db.refresh(user_b)
        user_a_id = user_a.id
        user_b_id = user_b.id

    async with AsyncClient(app=app, base_url="http://test") as ac:
        headers_a = {"X-User-ID": str(user_a_id)}
        headers_b = {"X-User-ID": str(user_b_id)}

        # Create session in live_adaptive mode
        create_res = await ac.post(
            "/sessions",
            json={
                "mode": "live_adaptive",
                "domain": "Cloud Architecture"
            },
            headers=headers_a
        )
        assert create_res.status_code == 201
        session_data = create_res.json()
        session_id = session_data["session_id"]
        q1_id = session_data["first_question"]["question_id"]
        q1_text = session_data["first_question"]["text"]

        # Verify session is initialized in store
        context = session_store.get_context(session_id)
        assert context["domain"] == "Cloud Architecture"
        assert context["first_question"] == q1_text
        assert len(context["history"]) == 0

        # Submit answer for Question 1
        answer_payload = {
            "question_id": q1_id,
            "filler_words": {"um": 1},
            "pace_wpm": 135.0,
            "pause_count": 1,
            "long_pause_seconds": 1.5,
            "repeated_words": {},
            "inappropriate_words": [],
            "facial_expression": {"confidence_score": 0.8},
            "answer_transcript": "I designed a scalable multi-region microservices architecture using AWS ECS, RDS and API Gateway."
        }

        submit_res = await ac.post(
            f"/sessions/{session_id}/answers",
            json=answer_payload,
            headers=headers_a
        )
        assert submit_res.status_code == 200
        res_data = submit_res.json()
        assert "analysis_id" in res_data
        
        # Verify content feedback is present (stubs)
        content_feedback = res_data["content_feedback"]
        assert "what_to_say_more" in content_feedback
        assert "what_to_avoid" in content_feedback
        assert "structural_tip" in content_feedback

        # Verify next question is returned
        next_q = res_data["next_question"]
        assert next_q["question_id"] is not None
        assert "Cloud Architecture" in next_q["text"]
        assert next_q["question_order"] == 2

        # Verify store has appended history (no transcript)
        context_after = session_store.get_context(session_id)
        assert len(context_after["history"]) == 1
        turn = context_after["history"][0]
        assert turn["question"] == q1_text
        assert "filler_words" in turn["analysis_summary"]
        # Transcript should NOT be in the history or session_store anywhere
        assert "transcript" not in str(context_after).lower()

        # Verify database has the record but NO transcript column exists / saved
        async with SessionLocal() as db:
            stmt = select(AnswerAnalysis).where(AnswerAnalysis.session_question_id == q1_id)
            db_res = await db.execute(stmt)
            analysis_rec = db_res.scalars().first()
            assert analysis_rec is not None
            assert analysis_rec.content_feedback == content_feedback
            # Double check database attributes do not have transcript
            assert not hasattr(analysis_rec, "answer_transcript")
            assert not hasattr(analysis_rec, "transcript")

import pytest
from httpx import AsyncClient
from app.main import app
from app.core.database import SessionLocal, engine
from sqlalchemy import delete, text, select
from app.models.user import User
from app.models.session import Session
from app.models.session_question import SessionQuestion
from app.models.answer_analysis import AnswerAnalysis

TEST_EMAIL_A = "user_a_answer_test@example.com"
TEST_EMAIL_B = "user_b_answer_test@example.com"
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
async def test_submit_answer_flow():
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

        # Create session in scripted_own mode
        questions = ["Question 1", "Question 2"]
        create_res = await ac.post(
            "/sessions",
            json={
                "mode": "scripted_own",
                "domain": "Behavioral",
                "questions": questions
            },
            headers=headers_a
        )
        assert create_res.status_code == 201
        session_data = create_res.json()
        session_id = session_data["session_id"]
        q1_id = session_data["first_question"]["question_id"]

        # Fetch the next question to find q2_id
        nq_res = await ac.get(f"/sessions/{session_id}/next-question", headers=headers_a)
        assert nq_res.status_code == 200
        assert nq_res.json()["question_id"] == q1_id

        # Submit answer for Question 1 (triggering first 3 rules by priority)
        answer_payload = {
            "question_id": q1_id,
            "filler_words": {"um": 4, "like": 1},  # Filler count = 5 (>3) -> triggers tip 1
            "pace_wpm": 170.0,                    # Pace = 170 (>160) -> triggers tip 2
            "pause_count": 3,                     # Pause count = 3 (>2) -> triggers tip 3
            "long_pause_seconds": 4.5,
            "repeated_words": {"basically": 3},    # Repeated count = 3 (>2) -> triggers tip 4 but capped
            "inappropriate_words": ["swear"],      # Inappropriate list not empty -> triggers tip 5 but capped
            "facial_expression": {"confidence_score": 0.3} # Confidence = 0.3 (<0.5) -> triggers tip 6 but capped
        }

        # Let's post it
        submit_res = await ac.post(
            f"/sessions/{session_id}/answers",
            json=answer_payload,
            headers=headers_a
        )
        assert submit_res.status_code == 200
        res_data = submit_res.json()
        assert "analysis_id" in res_data
        
        # Check that we got exactly 3 tips, matching priorities 1, 2, and 3
        # Tip 1: Fillers, Tip 2: Pace, Tip 3: Pauses
        delivery_tips = res_data["delivery_feedback"]
        assert len(delivery_tips) == 3
        assert "filler words" in delivery_tips[0]
        assert "pace was 170 WPM" in delivery_tips[1]
        assert "long pauses" in delivery_tips[2]

        # Check next question in submission response
        next_q = res_data["next_question"]
        assert next_q["question_id"] is not None
        assert next_q["text"] == "Question 2"
        assert next_q["question_order"] == 2
        q2_id = next_q["question_id"]

        # 403 Forbidden: User B tries to submit answer to User A's session
        submit_res_b = await ac.post(
            f"/sessions/{session_id}/answers",
            json={"question_id": q2_id, "filler_words": {}, "pace_wpm": 120.0, "pause_count": 0, "long_pause_seconds": 0.0, "repeated_words": {}, "inappropriate_words": [], "facial_expression": {}},
            headers=headers_b
        )
        assert submit_res_b.status_code == 403

        # 404 Not Found: Submit to non-existent session
        submit_res_missing = await ac.post(
            "/sessions/999999/answers",
            json={"question_id": q2_id, "filler_words": {}, "pace_wpm": 120.0, "pause_count": 0, "long_pause_seconds": 0.0, "repeated_words": {}, "inappropriate_words": [], "facial_expression": {}},
            headers=headers_a
        )
        assert submit_res_missing.status_code == 404

        # 404 Not Found: Submit a question_id that doesn't belong to the session
        submit_res_wrong_q = await ac.post(
            f"/sessions/{session_id}/answers",
            json={"question_id": 999999, "filler_words": {}, "pace_wpm": 120.0, "pause_count": 0, "long_pause_seconds": 0.0, "repeated_words": {}, "inappropriate_words": [], "facial_expression": {}},
            headers=headers_a
        )
        assert submit_res_wrong_q.status_code == 404

        # Answer the second question
        submit_res_q2 = await ac.post(
            f"/sessions/{session_id}/answers",
            json={"question_id": q2_id, "filler_words": {}, "pace_wpm": 120.0, "pause_count": 0, "long_pause_seconds": 0.0, "repeated_words": {}, "inappropriate_words": [], "facial_expression": {}},
            headers=headers_a
        )
        assert submit_res_q2.status_code == 200
        res_data_q2 = submit_res_q2.json()
        assert res_data_q2["next_question"]["question_id"] is None
        assert res_data_q2["next_question"]["text"] is None
        assert res_data_q2["next_question"]["question_order"] is None

        # Create a live adaptive session to test 404 on submission
        live_res = await ac.post(
            "/sessions",
            json={
                "mode": "live_adaptive",
                "domain": "General"
            },
            headers=headers_a
        )
        assert live_res.status_code == 201
        live_session_id = live_res.json()["session_id"]
        live_q1_id = live_res.json()["first_question"]["question_id"]

        submit_live_res = await ac.post(
            f"/sessions/{live_session_id}/answers",
            json={"question_id": live_q1_id, "filler_words": {}, "pace_wpm": 120.0, "pause_count": 0, "long_pause_seconds": 0.0, "repeated_words": {}, "inappropriate_words": [], "facial_expression": {}},
            headers=headers_a
        )
        assert submit_live_res.status_code == 404

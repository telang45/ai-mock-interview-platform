import pytest
from httpx import AsyncClient
from app.main import app
from app.core.database import SessionLocal, engine
from sqlalchemy import delete, text, select
from app.models.user import User
from app.models.session import Session

TEST_EMAIL_A = "user_a_session_test@example.com"
TEST_EMAIL_B = "user_b_session_test@example.com"
TEST_PASSWORD = "testpassword123"

@pytest.fixture
def anyio_backend():
    return "asyncio"

@pytest.fixture(autouse=True)
async def cleanup(anyio_backend):
    # Setup - delete test users if they exist
    async with SessionLocal() as db:
        await db.execute(delete(User).where(User.email.in_([TEST_EMAIL_A, TEST_EMAIL_B])))
        await db.commit()
    yield
    # Teardown - delete test users and dispose engine connections
    async with SessionLocal() as db:
        await db.execute(delete(User).where(User.email.in_([TEST_EMAIL_A, TEST_EMAIL_B])))
        await db.commit()
    await engine.dispose()

@pytest.mark.anyio
async def test_session_lifecycle():
    # 1. Setup two users to test ownership and endpoints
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
        # Define auth headers
        headers_a = {"X-User-ID": str(user_a_id)}
        headers_b = {"X-User-ID": str(user_b_id)}

        # 2. Test Session Creation: Mode 'scripted_own' (no questions list -> error 422)
        response = await ac.post(
            "/sessions",
            json={"mode": "scripted_own", "domain": "Software Engineering"},
            headers=headers_a
        )
        assert response.status_code == 422

        # 3. Test Session Creation: Mode 'scripted_own' (valid questions)
        questions = ["What is inheritance?", "Explain dependency injection."]
        response = await ac.post(
            "/sessions",
            json={
                "mode": "scripted_own",
                "domain": "Software Engineering",
                "questions": questions
            },
            headers=headers_a
        )
        assert response.status_code == 201
        data = response.json()
        session_id_a = data["session_id"]
        assert data["mode"] == "scripted_own"
        assert data["domain"] == "Software Engineering"
        assert data["status"] == "in_progress"
        assert data["first_question"]["text"] == "What is inheritance?"
        first_question_id = data["first_question"]["question_id"]
        assert isinstance(first_question_id, int)

        # 4. Test Session Creation: Mode 'scripted_bank' (no count -> error 422)
        response = await ac.post(
            "/sessions",
            json={"mode": "scripted_bank", "domain": "Backend Engineering"},
            headers=headers_a
        )
        assert response.status_code == 422

        # 5. Test Session Creation: Mode 'scripted_bank' (valid count)
        response = await ac.post(
            "/sessions",
            json={
                "mode": "scripted_bank",
                "domain": "Backend Engineering",
                "question_count": 2
            },
            headers=headers_a
        )
        assert response.status_code == 201
        bank_data = response.json()
        assert bank_data["first_question"]["text"] == "Placeholder question 1 for Backend Engineering domain."

        # 6. Test Session Creation: Mode 'live_adaptive'
        response = await ac.post(
            "/sessions",
            json={
                "mode": "live_adaptive",
                "domain": "System Design"
            },
            headers=headers_a
        )
        assert response.status_code == 201
        live_data = response.json()
        assert live_data["first_question"]["text"] == "Tell me about yourself."

        # 7. Test Ownership / Forbidden accesses (User B attempts to get next-question/end for User A's session)
        response = await ac.get(f"/sessions/{session_id_a}/next-question", headers=headers_b)
        assert response.status_code == 403
        
        response = await ac.post(f"/sessions/{session_id_a}/end", headers=headers_b)
        assert response.status_code == 403

        # 8. Test next-question navigation
        # Since first question (What is inheritance?) is unanswered, next-question should return first question details
        response = await ac.get(f"/sessions/{session_id_a}/next-question", headers=headers_a)
        assert response.status_code == 200
        nq_data = response.json()
        assert nq_data["question_id"] == first_question_id
        assert nq_data["text"] == "What is inheritance?"
        assert nq_data["question_order"] == 1

        # Simulate answering the first question by adding a row to answer_analysis
        async with SessionLocal() as db:
            await db.execute(
                text(
                    "INSERT INTO answer_analysis (session_id, session_question_id, pace_wpm, filler_words, pause_count, facial_expression) "
                    "VALUES (:session_id, :question_id, :pace_wpm, :filler_words, :pause_count, :facial_expression)"
                ),
                {
                    "session_id": session_id_a,
                    "question_id": first_question_id,
                    "pace_wpm": 150.0,
                    "filler_words": '{"um": 2, "like": 1}',
                    "pause_count": 2,
                    "facial_expression": '{"confidence_score": 0.8}'
                }
            )
            await db.commit()

        # Now, next-question should return the second question ("Explain dependency injection.")
        response = await ac.get(f"/sessions/{session_id_a}/next-question", headers=headers_a)
        assert response.status_code == 200
        nq_data = response.json()
        assert nq_data["text"] == "Explain dependency injection."
        assert nq_data["question_order"] == 2
        second_question_id = nq_data["question_id"]

        # Simulate answering the second question
        async with SessionLocal() as db:
            await db.execute(
                text(
                    "INSERT INTO answer_analysis (session_id, session_question_id, pace_wpm, filler_words, pause_count, facial_expression) "
                    "VALUES (:session_id, :question_id, :pace_wpm, :filler_words, :pause_count, :facial_expression)"
                ),
                {
                    "session_id": session_id_a,
                    "question_id": second_question_id,
                    "pace_wpm": 130.0,
                    "filler_words": '{"uh": 1}',
                    "pause_count": 4,
                    "facial_expression": '{"confidence_score": 0.6}'
                }
            )
            await db.commit()

        # Now, next-question should say "No more questions"
        response = await ac.get(f"/sessions/{session_id_a}/next-question", headers=headers_a)
        assert response.status_code == 200
        nq_data = response.json()
        assert nq_data["question_id"] is None
        assert nq_data["message"] == "No more questions. Ready to end session."

        # 9. Test ending session
        response = await ac.post(f"/sessions/{session_id_a}/end", headers=headers_a)
        assert response.status_code == 200
        end_data = response.json()
        assert end_data["session_id"] == session_id_a
        assert end_data["status"] == "completed"
        assert end_data["report"] is not None
        assert float(end_data["report"]["avg_pace_wpm"]) == 140.0
        assert end_data["report"]["total_filler_count"] == 4
        assert float(end_data["report"]["avg_confidence_score"]) == 0.7
        assert end_data["report"]["total_pause_count"] == 6
        assert end_data["report"]["metrics_breakdown"] is not None
        assert "answers" in end_data["report"]["metrics_breakdown"]

        # Verify database session state
        async with SessionLocal() as db:
            stmt = select(Session).where(Session.id == session_id_a)
            res = await db.execute(stmt)
            session_db = res.scalars().first()
            assert session_db.status == "completed"
            assert session_db.ended_at is not None

        # 10. Test ending session with NO answers (should return report: None)
        no_ans_session_res = await ac.post(
            "/sessions",
            json={
                "mode": "scripted_own",
                "domain": "Behavioral",
                "questions": ["Question 1"]
            },
            headers=headers_a
        )
        assert no_ans_session_res.status_code == 201
        no_ans_session_id = no_ans_session_res.json()["session_id"]
        
        response_no_ans = await ac.post(f"/sessions/{no_ans_session_id}/end", headers=headers_a)
        assert response_no_ans.status_code == 200
        end_data_no_ans = response_no_ans.json()
        assert end_data_no_ans["session_id"] == no_ans_session_id
        assert end_data_no_ans["status"] == "completed"
        assert end_data_no_ans["report"] is None

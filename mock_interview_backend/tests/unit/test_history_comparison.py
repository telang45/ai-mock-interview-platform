import pytest
from httpx import AsyncClient
from datetime import datetime, timezone
from app.main import app
from app.core.database import SessionLocal, engine
from sqlalchemy import delete, select
from app.models.user import User
from app.models.session import Session
from app.models.session_question import SessionQuestion
from app.models.answer_analysis import AnswerAnalysis
from app.models.session_report import SessionReport
from app.models.session_comparison import SessionComparison

TEST_EMAIL_A = "hist_comp_user_a@example.com"
TEST_EMAIL_B = "hist_comp_user_b@example.com"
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
async def test_history_and_comparison():
    # 1. Setup user A and user B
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

        # --- A. Test History Empty States ---
        response = await ac.get("/history", headers=headers_a)
        assert response.status_code == 200
        assert response.json()["sessions"] == []

        response = await ac.get("/comparison/eligible", headers=headers_a)
        assert response.status_code == 200
        assert response.json() == {"eligible": False, "completed_session_count": 0}

        # Attempt to compare with 0 sessions
        response = await ac.post("/comparison", json={"session_id_a": 999, "session_id_b": 999}, headers=headers_a)
        assert response.status_code == 403
        assert "not eligible" in response.json()["detail"].lower()

        # --- B. Create Mock Database Data for User A ---
        async with SessionLocal() as db:
            # Session 1: Software Engineering, Completed
            session_1 = Session(
                user_id=user_a_id,
                mode="scripted_own",
                domain="Software Engineering",
                status="completed",
                started_at=datetime(2026, 8, 1, 10, 0, 0, tzinfo=timezone.utc),
                ended_at=datetime(2026, 8, 1, 10, 30, 0, tzinfo=timezone.utc)
            )
            db.add(session_1)
            await db.flush()

            # Session 1 Questions
            q1 = SessionQuestion(session_id=session_1.id, question_order=1, question_text="Q1 Text", source="user_provided")
            db.add(q1)
            await db.flush()

            # Session 1 Answer Analysis
            ans1 = AnswerAnalysis(
                session_id=session_1.id,
                session_question_id=q1.id,
                filler_words={"um": 3},
                pace_wpm=130.0,
                pause_count=2,
                long_pause_seconds=0.0,
                facial_expression={"confidence_score": 0.8},
                delivery_feedback=["Good pace"],
                content_feedback={"tip": "Be more descriptive"},
                answered_at=datetime(2026, 8, 1, 10, 15, 0, tzinfo=timezone.utc)
            )
            db.add(ans1)

            # Session 1 Report
            rep1 = SessionReport(
                session_id=session_1.id,
                avg_pace_wpm=130.0,
                total_filler_count=3,
                avg_confidence_score=0.8000,
                total_pause_count=2,
                metrics_breakdown={"notes": "good session"},
                summary_text="Report 1 Summary"
            )
            db.add(rep1)

            # Session 2: System Design, Completed
            session_2 = Session(
                user_id=user_a_id,
                mode="scripted_own",
                domain="System Design",
                status="completed",
                started_at=datetime(2026, 8, 2, 11, 0, 0, tzinfo=timezone.utc),
                ended_at=datetime(2026, 8, 2, 11, 40, 0, tzinfo=timezone.utc)
            )
            db.add(session_2)
            await db.flush()

            # Session 2 Report
            rep2 = SessionReport(
                session_id=session_2.id,
                avg_pace_wpm=145.0,
                total_filler_count=1,
                avg_confidence_score=0.9200,
                total_pause_count=1,
                metrics_breakdown={"notes": "even better"},
                summary_text="Report 2 Summary"
            )
            db.add(rep2)

            # Session 3: In-Progress Session
            session_3 = Session(
                user_id=user_a_id,
                mode="live_adaptive",
                domain="Behavioral",
                status="in_progress",
                started_at=datetime(2026, 8, 3, 9, 0, 0, tzinfo=timezone.utc)
            )
            db.add(session_3)
            await db.commit()

            session_1_id = session_1.id
            session_2_id = session_2.id
            session_3_id = session_3.id

        # --- C. Test List History ---
        # User A has 2 completed sessions (session_1 and session_2).
        # In-progress sessions must NOT be returned by history list.
        response = await ac.get("/history", headers=headers_a)
        assert response.status_code == 200
        history_data = response.json()
        assert len(history_data["sessions"]) == 2
        # Order should be starting with most recent (session_2 first, then session_1)
        assert history_data["sessions"][0]["session_id"] == session_2_id
        assert history_data["sessions"][1]["session_id"] == session_1_id

        # Test filters: Domain filter
        response = await ac.get("/history?domain=System Design", headers=headers_a)
        assert response.status_code == 200
        assert len(response.json()["sessions"]) == 1
        assert response.json()["sessions"][0]["session_id"] == session_2_id

        # Test filters: Date range filter
        response = await ac.get("/history?start_date=2026-08-02&end_date=2026-08-03", headers=headers_a)
        assert response.status_code == 200
        assert len(response.json()["sessions"]) == 1
        assert response.json()["sessions"][0]["session_id"] == session_2_id

        # --- D. Test History Detail View ---
        # 1. Valid detail view of session_1
        response = await ac.get(f"/history/{session_1_id}", headers=headers_a)
        assert response.status_code == 200
        detail = response.json()
        assert detail["session_id"] == session_1_id
        assert detail["mode"] == "scripted_own"
        assert detail["domain"] == "Software Engineering"
        assert detail["status"] == "completed"
        assert len(detail["questions"]) == 1
        assert detail["questions"][0]["question_text"] == "Q1 Text"
        assert detail["questions"][0]["analysis"]["pace_wpm"] == 130.0
        assert detail["questions"][0]["analysis"]["delivery_feedback"] == ["Good pace"]
        assert detail["report"]["summary_text"] == "Report 1 Summary"
        assert detail["report"]["avg_confidence_score"] == 0.8000
        # No transcript stored or returned
        assert "transcript" not in detail

        # 2. Accessing in-progress session details: should return 400 Bad Request
        response = await ac.get(f"/history/{session_3_id}", headers=headers_a)
        assert response.status_code == 400
        assert "not completed" in response.json()["detail"].lower()

        # 3. Accessing session of another user: should return 403 Forbidden
        response = await ac.get(f"/history/{session_1_id}", headers=headers_b)
        assert response.status_code == 403
        assert "not authorized" in response.json()["detail"].lower()

        # 4. Accessing non-existent session: should return 404 Not Found
        response = await ac.get("/history/9999", headers=headers_a)
        assert response.status_code == 404

        # --- E. Test Comparison Eligibility ---
        response = await ac.get("/comparison/eligible", headers=headers_a)
        assert response.status_code == 200
        assert response.json() == {"eligible": True, "completed_session_count": 2}

        # --- F. Test Post Comparison ---
        # 1. Compare session_1 and session_2 for User A (valid comparison)
        compare_payload = {"session_id_a": session_1_id, "session_id_b": session_2_id}
        response = await ac.post("/comparison", json=compare_payload, headers=headers_a)
        assert response.status_code == 201
        comp_data = response.json()
        assert "comparison_id" in comp_data
        assert comp_data["session_a_metrics"]["avg_pace_wpm"] == 130.0
        assert comp_data["session_b_metrics"]["avg_pace_wpm"] == 145.0
        assert comp_data["session_a_metrics"]["summary_text"] == "Report 1 Summary"
        assert comp_data["session_b_metrics"]["summary_text"] == "Report 2 Summary"
        # Mocked or real LLM insight should be returned
        assert "llm_insight" in comp_data
        assert isinstance(comp_data["llm_insight"], str)
        assert len(comp_data["llm_insight"]) > 0

        # Check database to verify the comparison row was created
        async with SessionLocal() as db:
            stmt_comp = select(SessionComparison).where(SessionComparison.id == comp_data["comparison_id"])
            res_comp = await db.execute(stmt_comp)
            comp_db = res_comp.scalars().first()
            assert comp_db is not None
            assert comp_db.user_id == user_a_id
            assert comp_db.session_id_a == session_1_id
            assert comp_db.session_id_b == session_2_id
            assert comp_db.llm_insight == comp_data["llm_insight"]

        # 2. User B tries to compare User A's sessions: should return 403 Forbidden
        # User B has 0 completed sessions, so they are also not eligible
        response = await ac.post("/comparison", json=compare_payload, headers=headers_b)
        assert response.status_code == 403

        # Let's make User B eligible by creating 2 completed sessions for B
        async with SessionLocal() as db:
            s_b1 = Session(user_id=user_b_id, mode="live_adaptive", domain="Sales", status="completed")
            s_b2 = Session(user_id=user_b_id, mode="live_adaptive", domain="Sales", status="completed")
            db.add(s_b1)
            db.add(s_b2)
            await db.flush()

            rep_b1 = SessionReport(session_id=s_b1.id, avg_pace_wpm=100.0, total_filler_count=0)
            rep_b2 = SessionReport(session_id=s_b2.id, avg_pace_wpm=110.0, total_filler_count=1)
            db.add(rep_b1)
            db.add(rep_b2)
            await db.commit()

            s_b1_id = s_b1.id
            s_b2_id = s_b2.id

        # User B attempts to compare User A's session: should return 403 Forbidden
        response = await ac.post("/comparison", json={"session_id_a": session_1_id, "session_id_b": s_b2_id}, headers=headers_b)
        assert response.status_code == 403
        assert "not authorized" in response.json()["detail"].lower()

        # User B compares B's sessions: should succeed
        response = await ac.post("/comparison", json={"session_id_a": s_b1_id, "session_id_b": s_b2_id}, headers=headers_b)
        assert response.status_code == 201
        assert response.json()["session_a_metrics"]["avg_pace_wpm"] == 100.0
        assert response.json()["session_b_metrics"]["avg_pace_wpm"] == 110.0

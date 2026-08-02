import pytest
from httpx import AsyncClient
from datetime import datetime, date, timezone
from app.main import app
from app.core.database import SessionLocal, engine
from sqlalchemy import delete
from app.models.user import User
from app.models.session import Session
from app.models.session_report import SessionReport

TEST_EMAIL = "dashboard_test_user_777@example.com"
TEST_PASSWORD = "testpassword123"
TEST_NAME = "Dashboard Test User"

@pytest.fixture
def anyio_backend():
    return "asyncio"

@pytest.fixture(autouse=True)
async def cleanup(anyio_backend):
    async with SessionLocal() as db:
        await db.execute(delete(User).where(User.email == TEST_EMAIL))
        await db.commit()
    yield
    async with SessionLocal() as db:
        await db.execute(delete(User).where(User.email == TEST_EMAIL))
        await db.commit()
    await engine.dispose()

@pytest.mark.anyio
async def test_dashboard_endpoint():
    # 1. Register and setup test user
    async with SessionLocal() as db:
        test_user = User(email=TEST_EMAIL, password=TEST_PASSWORD, name=TEST_NAME)
        db.add(test_user)
        await db.commit()
        await db.refresh(test_user)
        user_id = test_user.id

    async with AsyncClient(app=app, base_url="http://test") as ac:
        headers = {"X-User-ID": str(user_id)}

        # 2. Test empty dashboard when no sessions/reports exist
        response = await ac.get("/dashboard", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert data["confidence_trend"] == []
        assert data["filler_trend"] == []
        assert data["pace_trend"] == []

        # 3. Create test sessions with reports at different dates/domains
        async with SessionLocal() as db:
            # Session 1: Software Engineering, Aug 1 2026
            session_1 = Session(
                user_id=user_id,
                mode="scripted_own",
                domain="Software Engineering",
                status="completed",
                started_at=datetime(2026, 8, 1, 10, 0, 0, tzinfo=timezone.utc)
            )
            db.add(session_1)
            await db.flush()

            report_1 = SessionReport(
                session_id=session_1.id,
                avg_pace_wpm=130.50,
                total_filler_count=4,
                avg_confidence_score=0.7500
            )
            db.add(report_1)

            # Session 2: System Design, Aug 2 2026
            session_2 = Session(
                user_id=user_id,
                mode="scripted_own",
                domain="System Design",
                status="completed",
                started_at=datetime(2026, 8, 2, 12, 0, 0, tzinfo=timezone.utc)
            )
            db.add(session_2)
            await db.flush()

            report_2 = SessionReport(
                session_id=session_2.id,
                avg_pace_wpm=150.00,
                total_filler_count=2,
                avg_confidence_score=0.9000
            )
            db.add(report_2)

            # Session 3: Software Engineering, Aug 3 2026
            session_3 = Session(
                user_id=user_id,
                mode="scripted_own",
                domain="Software Engineering",
                status="completed",
                started_at=datetime(2026, 8, 3, 14, 0, 0, tzinfo=timezone.utc)
            )
            db.add(session_3)
            await db.flush()

            report_3 = SessionReport(
                session_id=session_3.id,
                avg_pace_wpm=140.20,
                total_filler_count=6,
                avg_confidence_score=0.8000
            )
            db.add(report_3)
            await db.commit()

        # 4. Query unfiltered dashboard
        response = await ac.get("/dashboard", headers=headers)
        assert response.status_code == 200
        data = response.json()

        # Assert correct ordering by started_at (session_1, then session_2, then session_3)
        assert len(data["confidence_trend"]) == 3
        assert len(data["filler_trend"]) == 3
        assert len(data["pace_trend"]) == 3

        # Confidence trend checks
        assert data["confidence_trend"][0]["session_id"] == session_1.id
        assert "2026-08-01" in data["confidence_trend"][0]["date"]
        assert data["confidence_trend"][0]["avg_confidence"] == 0.75

        assert data["confidence_trend"][1]["session_id"] == session_2.id
        assert "2026-08-02" in data["confidence_trend"][1]["date"]
        assert data["confidence_trend"][1]["avg_confidence"] == 0.90

        assert data["confidence_trend"][2]["session_id"] == session_3.id
        assert "2026-08-03" in data["confidence_trend"][2]["date"]
        assert data["confidence_trend"][2]["avg_confidence"] == 0.80

        # Filler trend checks
        assert data["filler_trend"][0]["total_fillers"] == 4
        assert data["filler_trend"][1]["total_fillers"] == 2
        assert data["filler_trend"][2]["total_fillers"] == 6

        # Pace trend checks
        assert data["pace_trend"][0]["avg_pace"] == 130.5
        assert data["pace_trend"][1]["avg_pace"] == 150.0
        assert data["pace_trend"][2]["avg_pace"] == 140.2

        # 5. Query dashboard with domain filter
        response = await ac.get("/dashboard?domain=System Design", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert len(data["confidence_trend"]) == 1
        assert data["confidence_trend"][0]["session_id"] == session_2.id
        assert data["confidence_trend"][0]["avg_confidence"] == 0.90

        # 6. Query dashboard with start_date filter
        response = await ac.get("/dashboard?start_date=2026-08-02", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert len(data["confidence_trend"]) == 2
        assert data["confidence_trend"][0]["session_id"] == session_2.id
        assert data["confidence_trend"][1]["session_id"] == session_3.id

        # 7. Query dashboard with end_date filter
        response = await ac.get("/dashboard?end_date=2026-08-02", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert len(data["confidence_trend"]) == 2
        assert data["confidence_trend"][0]["session_id"] == session_1.id
        assert data["confidence_trend"][1]["session_id"] == session_2.id

        # 8. Query dashboard with both start and end date (range filter)
        response = await ac.get("/dashboard?start_date=2026-08-02&end_date=2026-08-03", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert len(data["confidence_trend"]) == 2
        assert data["confidence_trend"][0]["session_id"] == session_2.id
        assert data["confidence_trend"][1]["session_id"] == session_3.id

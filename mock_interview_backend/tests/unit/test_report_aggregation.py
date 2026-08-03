import pytest
from app.models.session import Session
from app.models.session_question import SessionQuestion
from app.models.answer_analysis import AnswerAnalysis
from app.services.report_service import generate_session_report

@pytest.mark.anyio
async def test_report_aggregation_logic(db, test_user):
    # 1. Setup session and questions
    session = Session(user_id=test_user.id, mode="scripted_own", domain="Engineering", status="in_progress")
    db.add(session)
    await db.flush()

    q1 = SessionQuestion(session_id=session.id, question_order=1, question_text="Q1", source="user_provided")
    q2 = SessionQuestion(session_id=session.id, question_order=2, question_text="Q2", source="user_provided")
    q3 = SessionQuestion(session_id=session.id, question_order=3, question_text="Q3", source="user_provided")
    db.add_all([q1, q2, q3])
    await db.flush()

    # 2. Add fixed AnswerAnalysis data
    ans1 = AnswerAnalysis(
        session_id=session.id,
        session_question_id=q1.id,
        pace_wpm=120.00,
        filler_words={"um": 2},
        pause_count=1,
        facial_expression={"confidence_score": 0.8}
    )
    ans2 = AnswerAnalysis(
        session_id=session.id,
        session_question_id=q2.id,
        pace_wpm=140.00,
        filler_words={"like": 3},
        pause_count=2,
        facial_expression={"confidence_score": 0.9}
    )
    ans3 = AnswerAnalysis(
        session_id=session.id,
        session_question_id=q3.id,
        pace_wpm=None,
        filler_words=None,
        pause_count=None,
        facial_expression=None
    )
    db.add_all([ans1, ans2, ans3])
    await db.commit()

    # 3. Call generate_session_report
    report = await generate_session_report(db, session.id)

    # 4. Assertions
    assert report is not None
    assert float(report.avg_pace_wpm) == pytest.approx(130.0)
    assert report.total_filler_count == 5
    assert float(report.avg_confidence_score) == pytest.approx(0.85)
    assert report.total_pause_count == 3

    assert report.metrics_breakdown is not None
    assert report.metrics_breakdown["avg_pace_wpm"] == pytest.approx(130.0)
    assert report.metrics_breakdown["total_filler_count"] == 5
    assert report.metrics_breakdown["avg_confidence_score"] == pytest.approx(0.85)
    assert report.metrics_breakdown["total_pause_count"] == 3

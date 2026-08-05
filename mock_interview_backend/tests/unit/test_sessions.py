import pytest
from httpx import AsyncClient
from sqlalchemy import text

@pytest.mark.anyio
async def test_session_lifecycle(client: AsyncClient, test_user, db):
    """
    Full session lifecycle test: create, navigate questions, simulate answers,
    end session, and verify report.
    """
    # ── 1. Create a scripted_own session ──────────────────────────
    questions = ["What is inheritance?", "Explain dependency injection."]
    resp = await client.post(
        "/sessions",
        json={
            "mode": "scripted_own",
            "domain": "Software Engineering",
            "questions": questions
        }
    )
    assert resp.status_code == 201
    data = resp.json()
    session_id = data["session_id"]
    assert data["mode"] == "scripted_own"
    assert data["first_question"]["text"] == "What is inheritance?"
    first_q_id = data["first_question"]["question_id"]

    # ── 2. Next‑question navigation (unanswered) ─────────────────
    resp = await client.get(f"/sessions/{session_id}/next-question")
    assert resp.status_code == 200
    nq_data = resp.json()
    # Should return the first question as it is unanswered
    assert nq_data["question_id"] == first_q_id
    assert nq_data["text"] == "What is inheritance?"

    # ── 3. Simulate answering the first question ─────────────────
    # Insert an answer_analysis row directly (simulates a submitted answer)
    await db.execute(
        text(
            "INSERT INTO answer_analysis (session_id, session_question_id, pace_wpm, filler_words, pause_count, facial_expression) "
            "VALUES (:session_id, :question_id, :pace_wpm, :filler_words, :pause_count, :facial_expression)"
        ),
        {
            "session_id": session_id,
            "question_id": first_q_id,
            "pace_wpm": 150.0,
            "filler_words": '{"um": 2, "like": 1}',
            "pause_count": 2,
            "facial_expression": '{"confidence_score": 0.8}'
        }
    )
    await db.commit()

    # ── 4. Next question should now be the second one ────────────
    resp = await client.get(f"/sessions/{session_id}/next-question")
    assert resp.status_code == 200
    nq_data = resp.json()
    assert nq_data["text"] == "Explain dependency injection."
    second_q_id = nq_data["question_id"]

    # ── 5. Simulate answering the second question ────────────────
    await db.execute(
        text(
            "INSERT INTO answer_analysis (session_id, session_question_id, pace_wpm, filler_words, pause_count, facial_expression) "
            "VALUES (:session_id, :question_id, :pace_wpm, :filler_words, :pause_count, :facial_expression)"
        ),
        {
            "session_id": session_id,
            "question_id": second_q_id,
            "pace_wpm": 130.0,
            "filler_words": '{"uh": 1}',
            "pause_count": 4,
            "facial_expression": '{"confidence_score": 0.6}'
        }
    )
    await db.commit()

    # ── 6. No more questions ─────────────────────────────────────
    resp = await client.get(f"/sessions/{session_id}/next-question")
    assert resp.status_code == 200
    nq_data = resp.json()
    assert nq_data["question_id"] is None
    assert "No more questions" in nq_data["message"]

    # ── 7. End session and verify report ─────────────────────────
    resp = await client.post(f"/sessions/{session_id}/end")
    assert resp.status_code == 200
    end_data = resp.json()
    assert end_data["session_id"] == session_id
    assert end_data["status"] == "completed"
    report = end_data["report"]
    assert report is not None
    # Average pace = (150 + 130) / 2 = 140.0
    assert float(report["avg_pace_wpm"]) == 140.0
    # Total fillers = 2+1 + 1 = 4
    assert report["total_filler_count"] == 4
    # Average confidence = (0.8 + 0.6) / 2 = 0.7
    assert float(report["avg_confidence_score"]) == 0.7
    # Total pauses = 2 + 4 = 6
    assert report["total_pause_count"] == 6
    assert "metrics_breakdown" in report
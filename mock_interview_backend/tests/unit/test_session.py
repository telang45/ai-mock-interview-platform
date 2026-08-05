import pytest
from httpx import AsyncClient

@pytest.mark.anyio
async def test_session_lifecycle(client: AsyncClient):
    """
    Full session lifecycle test: create, navigate questions, submit answers,
    end session, and verify report.
    """
    # 1. Create a scripted_own session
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
    first_q_id = data["first_question"]["question_id"]

    # 2. Submit an answer for the first question via the API
    resp = await client.post(
        f"/sessions/{session_id}/answers",
        json={
            "question_id": first_q_id,
            "filler_words": {"um": 2, "like": 1},
            "pace_wpm": 150.0,
            "pause_count": 2,
            "long_pause_seconds": 1.5,
            "repeated_words": {},
            "inappropriate_words": [],
            "facial_expression": {"confidence_score": 0.8}
        }
    )
    assert resp.status_code == 201
    answer_data = resp.json()
    # The response includes the next question
    next_q = answer_data["next_question"]
    assert next_q is not None
    second_q_id = next_q["question_id"]
    assert next_q["text"] == "Explain dependency injection."

    # 3. Submit an answer for the second question
    resp = await client.post(
        f"/sessions/{session_id}/answers",
        json={
            "question_id": second_q_id,
            "filler_words": {"uh": 1},
            "pace_wpm": 130.0,
            "pause_count": 4,
            "long_pause_seconds": 2.0,
            "repeated_words": {},
            "inappropriate_words": [],
            "facial_expression": {"confidence_score": 0.6}
        }
    )
    assert resp.status_code == 201
    answer_data = resp.json()
    next_q = answer_data["next_question"]
    assert next_q is None  # No more questions

    # 4. End the session and check the report
    resp = await client.post(f"/sessions/{session_id}/end")
    assert resp.status_code == 200
    end_data = resp.json()
    assert end_data["status"] == "completed"
    report = end_data["report"]
    assert report is not None
    assert float(report["avg_pace_wpm"]) == 140.0
    assert report["total_filler_count"] == 4
    assert float(report["avg_confidence_score"]) == 0.7
    assert report["total_pause_count"] == 6
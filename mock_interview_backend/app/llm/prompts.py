def question_bank_prompt(domain: str, count: int) -> str:
    return (
        f"You are an expert interviewer. Generate exactly {count} unique, professional interview questions "
        f"for the '{domain}' domain.\n"
        "Return ONLY a raw JSON array of strings, like: [\"Question one\", \"Question two\"]\n"
        "Do NOT return an object with keys, do NOT add markdown, do NOT add any other text."
    )

def first_question_prompt(domain: str) -> str:
    return (
        f"You are an expert interviewer. Ask an opening interview question for a candidate in the '{domain}' domain."
    )

def next_question_prompt(domain: str, history: list[dict], latest_transcript: str) -> str:
    history_str = ""
    for idx, turn in enumerate(history, 1):
        history_str += f"Turn {idx}:\n"
        history_str += f"- Question asked: {turn.get('question')}\n"
        history_str += f"- Delivery Metrics Summary: {turn.get('analysis_summary')}\n"
    
    return (
        f"You are an expert interviewer conducting a live adaptive interview in the '{domain}' domain.\n"
        f"Here is the history of the interview so far:\n{history_str}\n"
        f"The candidate's latest response to the most recent question is:\n\"{latest_transcript}\"\n\n"
        "Based on this history and their latest response, generate a specific follow-up question. "
        "Return only the question text."
    )

def content_feedback_prompt(domain: str, question: str, transcript: str, analysis_summary: dict) -> str:
    return (
        f"You are an expert interview coach. Analyze the candidate's response to the interview question below in the '{domain}' domain.\n"
        f"Question: {question}\n"
        f"Candidate's Response: \"{transcript}\"\n"
        f"Delivery Metrics (filler words, pace, pause count, etc.): {analysis_summary}\n\n"
        "Provide constructive content feedback as a JSON object with exactly these three keys and **only string values** (no lists, no objects).\n"
        "- \"what_to_say_more\": A single sentence suggesting what key points, details, or metrics to add or emphasize.\n"
        "- \"what_to_avoid\": A single sentence describing something to avoid or rephrase.\n"
        "- \"structural_tip\": A single sentence on how to structure the answer better (e.g., using the STAR method).\n\n"
        "Example: {\"what_to_say_more\": \"Quantify your impact with specific metrics.\", \"what_to_avoid\": \"Avoid vague statements like 'we handled it'.\", \"structural_tip\": \"Use STAR: Situation, Task, Action, Result.\"}\n\n"
        "Return ONLY the JSON object. No markdown, no extra text."
    )

def comparison_prompt(metrics_a: dict, metrics_b: dict) -> str:
    return (
        f"You are an interview coach. Compare the candidate's performance across two interview sessions:\n"
        f"Session A Metrics: {metrics_a}\n"
        f"Session B Metrics: {metrics_b}\n\n"
        "Produce a short, concise comparative insight highlighting progress or areas that need further attention. "
        "Keep it under 3 sentences."
    )

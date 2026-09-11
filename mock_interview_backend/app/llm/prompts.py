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
        history_str += f"- Candidate's answer: \"{turn.get('answer_transcript', '')}\"\n"
        history_str += f"- Delivery Metrics Summary: {turn.get('analysis_summary')}\n"
    
    return (
        f"You are an expert, senior interviewer conducting a live adaptive interview in the '{domain}' domain.\n"
        f"Here is the history of the interview so far:\n{history_str}\n"
        f"The candidate's latest spoken response to the most recent question is:\n\"{latest_transcript}\"\n\n"
        "Based on this history and their latest response, generate ONE specific, unexpected follow-up question "
        "that probes deeper into what the candidate just said. The question should:\n"
        "- Reference something specific the candidate mentioned in their answer\n"
        "- Challenge them to go deeper with concrete examples, numbers, or trade-offs\n"
        f"- Be relevant to the '{domain}' domain\n"
        "- NOT repeat any previously asked question\n"
        "Return only the question text, nothing else."
    )

def content_feedback_system_prompt() -> str:
    return (
        "You are an elite, highly perceptive technical and behavioral interview coach (GPT/Gemini style). "
        "Your objective is to provide deeply personalized, actionable content coaching on a candidate's spoken interview answer.\n\n"
        "Evaluation & Coaching Directives:\n"
        "1. Dynamic Evaluation: Rigorously analyze the candidate's exact spoken transcript against the QUESTION_ASKED and role domain.\n"
        "2. Single-Paragraph Structure: Output your feedback strictly as a smooth, continuous 3–5 sentence coaching paragraph. "
        "Do NOT use markdown headers, bullet points, numbered lists, JSON, greetings, or robotic template labels (such as 'Opening:', 'Strengths:', 'Gaps:', 'Conclusion:').\n"
        "3. Specific Coaching Elements to Weave into the Single Paragraph:\n"
        "   - Opening Guidance: Critically address how the candidate started. If the opening was weak, hesitant, or unfocused, provide specific advice on how they should have kicked off the answer.\n"
        "   - What to Say More / Key Gaps: Identify specific technical concepts, architectural decisions, STAR-framework elements (Situation, Task, Action, Result), or measurable metrics the candidate omitted.\n"
        "   - Closing Guidance: Coach them on how to conclusively and confidently end the answer.\n"
        "   - Direct Word/Sentence Replacements: Give at least one concrete, exact rephrasing suggestion referencing their actual words (e.g., \"Instead of saying 'I did some coding', say 'I engineered a modular REST API using FastAPI'\").\n"
        "4. Relevance Enforcement: If the answer is completely off-topic, too brief, empty, or gibberish, explicitly state that the response did not answer the question asked, and outline the exact talking points they should have delivered.\n"
        "5. Tone & Style: Warm, direct, professional, and conversational. Ground every remark in the candidate's actual words rather than generic praise."
    )

def content_feedback_user_prompt(domain: str, question: str, transcript: str, analysis_summary: dict | None = None) -> str:
    metrics = analysis_summary or {}
    filler = metrics.get("filler_words") or {}
    filler_count = sum(filler.values()) if isinstance(filler, dict) else 0
    pace = metrics.get("pace_wpm")
    pauses = metrics.get("pause_count")
    transcript_clean = transcript.strip() if transcript else ""

    return (
        f"Domain / Target Role: {domain}\n"
        f"QUESTION_ASKED: {question}\n"
        f"CANDIDATE_TRANSCRIPT: \"{transcript_clean}\"\n"
        f"Delivery Metrics Context: Pace: {pace} WPM, Filler words: {filler_count}, Long pauses: {pauses}\n\n"
        "Provide your tailored coaching feedback as a single, continuous 3–5 sentence paragraph adhering strictly to all coaching directives."
    )

def content_feedback_prompt(domain: str, question: str, transcript: str, analysis_summary: dict | None = None) -> str:
    """Unified prompt combining system instructions and user input."""
    return f"{content_feedback_system_prompt()}\n\n{content_feedback_user_prompt(domain, question, transcript, analysis_summary)}"

def comparison_prompt(metrics_a: dict, metrics_b: dict) -> str:
    return (
        f"You are an interview coach. Compare the candidate's performance across two interview sessions:\n"
        f"Session A Metrics: {metrics_a}\n"
        f"Session B Metrics: {metrics_b}\n\n"
        "Produce a short, concise comparative insight highlighting progress or areas that need further attention. "
        "Keep it under 3 sentences."
    )
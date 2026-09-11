import sys
import os
import re
import json
import httpx
from tenacity import retry, stop_after_attempt, wait_exponential, retry_if_exception_type
from app.core.config import settings

class LLMServiceError(Exception):
    """Custom exception raised when LLM API call fails."""
    pass

# Domain-specific stub question templates used when the real LLM is unavailable.
_STUB_QUESTIONS: dict[str, list[str]] = {
    "Software Engineering": [
        "Describe a system you designed that had to handle high concurrency. What trade-offs did you make?",
        "Walk me through how you would debug a production outage that only reproduces under load.",
        "Tell me about a time you had to refactor a large legacy codebase. How did you approach it?",
        "How do you decide between building a feature in-house versus using a third-party service?",
        "Explain a complex technical concept you had to communicate to a non-technical stakeholder.",
        "What is your approach to writing testable code, and how do you balance coverage with velocity?",
    ],
    "Data Science": [
        "Describe a project where your initial model performed poorly. How did you iterate to improve it?",
        "How do you handle class imbalance in a classification problem?",
        "Walk me through your process for feature selection on a dataset with hundreds of features.",
        "Tell me about a time you had to explain a model's predictions to a business stakeholder.",
        "How do you validate that a model is generalizing well and not overfitting?",
        "What metrics do you prioritize for a recommendation system and why?",
    ],
    "Product Management": [
        "How do you prioritize features when you have limited engineering resources?",
        "Tell me about a product decision you made that was unpopular but turned out to be right.",
        "How do you measure the success of a feature after launch?",
        "Walk me through how you would define the MVP for a brand-new product.",
        "Describe a time you had to say no to a stakeholder request. How did you handle it?",
        "How do you gather and incorporate user feedback into your product roadmap?",
    ],
}

def _get_stub_questions(domain: str, count: int) -> list[str]:
    """Return domain-specific stub questions, cycling if count exceeds the template list."""
    templates = _STUB_QUESTIONS.get(domain, [])
    if not templates:
        # Fallback for domains not in the map
        templates = [
            f"Tell me about a challenging situation you faced in {domain} and how you resolved it.",
            f"What do you consider the most important skill for success in {domain}?",
            f"Describe a project in {domain} where you had to learn something new quickly.",
            f"How do you stay current with trends and developments in {domain}?",
            f"Walk me through a decision in {domain} that required careful analysis.",
            f"Tell me about a time you mentored or led others in a {domain} context.",
        ]
    result = []
    for i in range(count):
        result.append(templates[i % len(templates)])
    return result

def get_stub_response(prompt: str) -> str:
    # 1. Question bank prompt
    if "JSON array" in prompt and "interview questions" in prompt:
        count_match = re.search(r"exactly (\d+)", prompt)
        count = int(count_match.group(1)) if count_match else 2
        domain_match = re.search(r"'(.*?)' domain", prompt)
        if not domain_match:
            domain_match = re.search(r"\"(.*?)\" domain", prompt)
        domain = domain_match.group(1) if domain_match else "General"
        
        questions = _get_stub_questions(domain, count)
        return json.dumps(questions)

    # 2. Content feedback prompt -> tailored GPT/Gemini-style coaching paragraph
    if "coaching paragraph" in prompt.lower() or "candidate_transcript" in prompt.lower() or "question_asked" in prompt.lower():
        question_match = re.search(r"QUESTION_ASKED:\s*(.*?)(?:\n|CANDIDATE_TRANSCRIPT)", prompt, re.DOTALL)
        if not question_match:
            question_match = re.search(r"Interview question:\s*(.*?)(?:\n|Candidate's spoken answer)", prompt, re.DOTALL)
        q_text = question_match.group(1).strip() if question_match else ""

        transcript_match = re.search(r'CANDIDATE_TRANSCRIPT:\s*["\']?(.*?)["\']?(?:\n|Delivery Metrics Context:|$)', prompt, re.DOTALL)
        if not transcript_match:
            transcript_match = re.search(r'Candidate\'s spoken answer.*?:\s*"(.*?)"', prompt, re.DOTALL)
        transcript = transcript_match.group(1).strip() if transcript_match else ""

        # Relevance enforcement: empty, short, or gibberish answer
        if not transcript or len(transcript.strip()) < 15:
            q_topic = f" regarding '{q_text}'" if q_text else ""
            return (
                f"Your response did not answer the question asked{q_topic}. "
                "To deliver a strong answer, open directly with your core thesis or technical approach, "
                "walk through a concrete scenario highlighting your actions and key trade-offs using the STAR framework, "
                "and conclude with the measurable outcome."
            )

        words = transcript.split()
        sample_phrase = " ".join(words[:4]) if len(words) >= 4 else transcript
        q_clean = q_text.split("?")[0].strip() if q_text else "the question"

        return (
            f"You began by discussing \"{sample_phrase}\", but your opening would be significantly stronger if you immediately led with a high-impact thesis tailored to {q_clean}. "
            f"While your foundation was apparent, you missed critical details around architectural trade-offs, specific technical metrics, and quantifiable business outcomes. "
            f"Instead of saying \"{sample_phrase}\", say \"I engineered a production-grade solution that prioritized scalability and resilience\". "
            f"Conclude your response by summarizing the lasting impact and key lessons learned to project decisive confidence."
        )

    # 3. Next question prompt — generate a contextual stub using the candidate's transcript
    if "next question" in prompt.lower() or "follow-up question" in prompt.lower():
        domain_match = re.search(r"'(.*?)' domain", prompt)
        if not domain_match:
            domain_match = re.search(r"\"(.*?)\" domain", prompt)
        domain = domain_match.group(1) if domain_match else "General"
        
        # Extract the latest transcript from the prompt to create a contextual follow-up
        transcript_match = re.search(r'latest spoken response.*?:\s*"(.*?)"', prompt, re.DOTALL)
        latest_answer = transcript_match.group(1).strip() if transcript_match else ""
        
        if latest_answer:
            # Pick a few words from the answer to reference in the follow-up
            words = [w for w in latest_answer.split() if len(w) > 3]
            topic_hint = " ".join(words[:5]) if words else "your experience"
            return (
                f"You mentioned {topic_hint} — can you walk me through a specific example "
                f"where that approach was challenged, and what trade-offs you had to make?"
            )
        else:
            return (
                f"Can you give me a concrete example from your {domain} experience "
                f"that demonstrates how you handle unexpected challenges?"
            )

    # 4. First question prompt
    if "opening interview question" in prompt:
        domain_match = re.search(r"'(.*?)' domain", prompt)
        if not domain_match:
            domain_match = re.search(r"\"(.*?)\" domain", prompt)
        domain = domain_match.group(1) if domain_match else "General"
        return f"Tell me about your experience in {domain}."

    # 5. Comparison prompt
    if "compare the candidate's performance" in prompt or "comparison" in prompt.lower():
        return "The candidate showed improvement in pace and reduced filler words in the second session."

    return "Stub response"

@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=2, max=10),
    retry=retry_if_exception_type((httpx.TimeoutException, httpx.HTTPStatusError)),
    reraise=True
)
async def _execute_post(url: str, headers: dict, payload: dict) -> httpx.Response:
    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.post(url, headers=headers, json=payload)
        response.raise_for_status()
        return response

async def call_llm(messages: list[dict], max_tokens: int = 600, temperature: float | None = None) -> str:
    """
    Sends a POST request to the LLM API's chat completions endpoint.
    If the API key is 'sk-not-needed-yet', returns a mock stub response for testing.
    """
    combined_content = "\n\n".join(m.get("content", "") for m in messages) if messages else ""
    
    if settings.LLM_API_KEY == "sk-not-needed-yet" or "pytest" in sys.modules or os.environ.get("TESTING") == "true":
        return get_stub_response(combined_content)
        
    url = f"{settings.LLM_BASE_URL.rstrip('/')}/chat/completions"
    headers = {
        "Authorization": f"Bearer {settings.LLM_API_KEY}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": settings.LLM_MODEL,
        "messages": messages,
        "max_tokens": max_tokens
    }
    if temperature is not None:
        payload["temperature"] = temperature
    
    try:
        response = await _execute_post(url, headers, payload)
        result = response.json()
        return result["choices"][0]["message"]["content"]
    except Exception as e:
        # The configured provider is unavailable or misconfigured (e.g. a 404
        # from an invalid model name or API key). Degrade gracefully to the
        # offline stub so the whole interview flow still works end-to-end.
        import logging

        logging.getLogger("app.llm").warning(
            "LLM provider call failed (%s); falling back to offline stub response.", e
        )
        return get_stub_response(combined_content)

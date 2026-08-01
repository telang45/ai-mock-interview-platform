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

def get_stub_response(prompt: str) -> str:
    # 1. Question bank prompt
    if "JSON array" in prompt and "interview questions" in prompt:
        count_match = re.search(r"exactly (\d+)", prompt)
        count = int(count_match.group(1)) if count_match else 2
        domain_match = re.search(r"'(.*?)' domain", prompt)
        if not domain_match:
            domain_match = re.search(r"\"(.*?)\" domain", prompt)
        domain = domain_match.group(1) if domain_match else "General"
        
        questions = [f"Placeholder question {i} for {domain} domain." for i in range(1, count + 1)]
        return json.dumps(questions)

    # 2. Content feedback prompt
    if "what_to_say_more" in prompt:
        return json.dumps({
            "what_to_say_more": "Mention more concrete examples and quantitative metrics to back up your achievements.",
            "what_to_avoid": "Avoid vague generalities and overly casual phrasing.",
            "structural_tip": "Structure your response using the STAR method (Situation, Task, Action, Result) to improve clarity."
        })

    # 3. Next question prompt
    if "next question" in prompt.lower() or "follow-up question" in prompt.lower():
        domain_match = re.search(r"'(.*?)' domain", prompt)
        if not domain_match:
            domain_match = re.search(r"\"(.*?)\" domain", prompt)
        domain = domain_match.group(1) if domain_match else "General"
        
        # Count turns in history to match (Turn {n})
        turns = re.findall(r"Turn \d+", prompt)
        num_answered = len(turns)
        return f"Based on your previous answer in the {domain} domain, can you describe how you managed the scope and timeline for this system (Turn {num_answered + 1})?"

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

async def call_llm(messages: list[dict], max_tokens: int = 600) -> str:
    """
    Sends a POST request to the LLM API's chat completions endpoint.
    If the API key is 'sk-not-needed-yet', returns a mock stub response for testing.
    """
    last_message = messages[-1]["content"] if messages else ""
    
    if settings.LLM_API_KEY == "sk-not-needed-yet" or "pytest" in sys.modules or os.environ.get("TESTING") == "true":
        return get_stub_response(last_message)
        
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
    
    try:
        response = await _execute_post(url, headers, payload)
        result = response.json()
        return result["choices"][0]["message"]["content"]
    except (httpx.TimeoutException, httpx.HTTPStatusError) as e:
        raise LLMServiceError(f"LLM API request failed: {str(e)}") from e
    except Exception as e:
        raise LLMServiceError(f"LLM Client encountered an unexpected error: {str(e)}") from e

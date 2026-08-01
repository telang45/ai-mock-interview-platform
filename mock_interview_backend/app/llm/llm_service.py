import json
import ast
import re
from app.llm.client import call_llm, LLMServiceError
from app.llm import prompts

def _clean_json_response(text: str) -> str:
    """Remove markdown code fences and any surrounding text."""
    text = text.strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].startswith("```"):
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    return text

def _extract_json(text: str, is_array: bool = True) -> str:
    """Extract the outermost JSON object or array from the text."""
    text = text.strip()
    start_char = "[" if is_array else "{"
    end_char = "]" if is_array else "}"
    start_idx = text.find(start_char)
    end_idx = text.rfind(end_char)
    if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
        return text[start_idx:end_idx + 1]
    return text

def _parse_json(text: str):
    """Parse JSON, falling back to ast.literal_eval for Python literals like dict/set."""
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        try:
            return ast.literal_eval(text)
        except Exception as e:
            raise json.JSONDecodeError(f"Could not parse as JSON or Python literal: {e}", text, 0)

async def generate_question_bank(domain: str, count: int) -> list[str]:
    """Return a list of exactly `count` interview questions."""
    prompt = prompts.question_bank_prompt(domain, count)
    messages = [{"role": "user", "content": prompt}]
    try:
        response_text = await call_llm(messages)
        cleaned = _clean_json_response(response_text)
        extracted = _extract_json(cleaned, is_array=True)
        questions_data = _parse_json(extracted)

        # Convert any reasonable structure to a list of question strings
        if isinstance(questions_data, list):
            questions = [str(q) for q in questions_data]
        elif isinstance(questions_data, dict):
            questions = [str(v) for v in questions_data.values()]
        elif isinstance(questions_data, set):
            questions = [str(q) for q in questions_data]
        else:
            raise LLMServiceError(f"Unexpected LLM response type: {type(questions_data)}")

        # Fallback: if we got fewer questions than requested, try to split by newlines or numbers
        if len(questions) < count:
            fallback_text = response_text
            lines = [line.strip() for line in fallback_text.splitlines() if line.strip()]
            lines = [l for l in lines if not l.startswith("```")]
            numbered = [re.sub(r'^\d+[\.\)]\s*', '', l).strip() for l in lines if re.match(r'^\d+[\.\)]', l)]
            if len(numbered) >= count:
                questions = numbered[:count]

        return questions[:count]

    except (LLMServiceError, json.JSONDecodeError) as e:
        raise LLMServiceError(f"Failed to generate question bank: {str(e)}") from e

async def generate_first_question(domain: str) -> str:
    prompt = prompts.first_question_prompt(domain)
    messages = [{"role": "user", "content": prompt}]
    try:
        return await call_llm(messages)
    except LLMServiceError as e:
        raise LLMServiceError(f"Failed to generate first question: {str(e)}") from e

async def generate_next_question(domain: str, history: list[dict], latest_transcript: str) -> str:
    prompt = prompts.next_question_prompt(domain, history, latest_transcript)
    messages = [{"role": "user", "content": prompt}]
    try:
        return await call_llm(messages)
    except LLMServiceError as e:
        raise LLMServiceError(f"Failed to generate next question: {str(e)}") from e

async def generate_content_feedback(domain: str, question: str, transcript: str, analysis_summary: dict) -> dict:
    prompt = prompts.content_feedback_prompt(domain, question, transcript, analysis_summary)
    messages = [{"role": "user", "content": prompt}]
    try:
        response_text = await call_llm(messages)
        cleaned = _clean_json_response(response_text)
        extracted = _extract_json(cleaned, is_array=False)
        feedback = _parse_json(extracted)
        if not isinstance(feedback, dict):
            raise LLMServiceError("LLM response did not contain a JSON object")

        # Flatten any list or dict values to single strings (the LLM sometimes returns nested objects)
        flat_feedback = {}
        for key, value in feedback.items():
            if isinstance(value, list):
                flat_feedback[key] = " ".join(str(v) for v in value if v)
            elif isinstance(value, dict):
                flat_feedback[key] = " ".join(str(v) for v in value.values())
            else:
                flat_feedback[key] = str(value)

        return flat_feedback
    except (LLMServiceError, json.JSONDecodeError) as e:
        raise LLMServiceError(f"Failed to generate content feedback: {str(e)}") from e

async def generate_comparison_insight(metrics_a: dict, metrics_b: dict) -> str:
    prompt = prompts.comparison_prompt(metrics_a, metrics_b)
    messages = [{"role": "user", "content": prompt}]
    try:
        return await call_llm(messages)
    except LLMServiceError as e:
        raise LLMServiceError(f"Failed to generate comparison insight: {str(e)}") from e

import pytest
from unittest.mock import patch
from app.llm.llm_service import (
    _clean_json_response,
    _extract_json,
    _parse_json,
    generate_question_bank
)

def test_clean_json_response():
    # Remove markdown code fences
    response = "```json\n{'key': 'value'}\n```"
    assert _clean_json_response(response) == "{'key': 'value'}"

    response_no_fences = "  {'key': 'value'}  "
    assert _clean_json_response(response_no_fences) == "{'key': 'value'}"

def test_extract_json():
    # Array extraction
    response = "Some text before [\"item1\", \"item2\"] some text after"
    assert _extract_json(response, is_array=True) == "[\"item1\", \"item2\"]"

    # Object extraction
    response_obj = "Text before {\"key\": \"value\"} text after"
    assert _extract_json(response_obj, is_array=False) == "{\"key\": \"value\"}"

def test_parse_json():
    # Standard JSON dict
    assert _parse_json('{"a": 1}') == {"a": 1}

    # Python single-quoted literal dict
    assert _parse_json("{'a': 1}") == {"a": 1}

@pytest.mark.anyio
@patch("app.llm.llm_service.call_llm")
async def test_generate_question_bank_varied_formats(mock_call):
    # 1. Clean JSON Array inside fences
    mock_call.return_value = "```json\n[\"What is OOP?\", \"Explain polymorphism.\"]\n```"
    result = await generate_question_bank("Java", 2)
    assert result == ["What is OOP?", "Explain polymorphism."]

    # 2. JSON Dictionary return (key-value mapped)
    mock_call.return_value = '{"1": "Explain concurrency.", "2": "What is garbage collection?"}'
    result = await generate_question_bank("Java", 2)
    assert result == ["Explain concurrency.", "What is garbage collection?"]

    # 3. Fallback extraction: valid JSON array but fewer questions than requested
    # It parses successfully, then triggers the fallback parser to split by numbered lines
    mock_call.return_value = '["Question A"]\n1. Question A\n2. Question B\n'
    result = await generate_question_bank("Java", 2)
    assert result == ["Question A", "Question B"]

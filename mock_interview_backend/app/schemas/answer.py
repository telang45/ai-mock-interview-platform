from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class AnswerSubmitRequest(BaseModel):
    question_id: int
    filler_words: Dict[str, int]
    pace_wpm: float
    pause_count: int
    long_pause_seconds: float
    repeated_words: Dict[str, int]
    inappropriate_words: List[str]
    facial_expression: Dict[str, Any]
    answer_transcript: Optional[str] = None

class NextQuestionInfo(BaseModel):
    question_id: Optional[int] = None
    text: Optional[str] = None
    question_order: Optional[int] = None

class AnswerSubmitResponse(BaseModel):
    analysis_id: int
    delivery_feedback: List[str]
    next_question: Optional[NextQuestionInfo] = None
    content_feedback: Optional[Dict[str, str]] = None

from pydantic import BaseModel, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime

class HistorySessionItem(BaseModel):
    session_id: int
    mode: str
    domain: Optional[str] = None
    started_at: datetime
    ended_at: Optional[datetime] = None
    status: str

    model_config = ConfigDict(from_attributes=True)

class HistoryListResponse(BaseModel):
    sessions: List[HistorySessionItem]

    model_config = ConfigDict(from_attributes=True)

class AnswerAnalysisDetail(BaseModel):
    id: int
    session_question_id: int
    filler_words: Optional[Dict[str, Any]] = None
    pace_wpm: Optional[float] = None
    pause_count: Optional[int] = None
    long_pause_seconds: Optional[float] = None
    repeated_words: Optional[Dict[str, Any]] = None
    inappropriate_words: Optional[List[str]] = None
    facial_expression: Optional[Dict[str, Any]] = None
    delivery_feedback: Optional[List[str]] = None
    content_feedback: Optional[Dict[str, Any]] = None
    answered_at: datetime

    model_config = ConfigDict(from_attributes=True)

class SessionQuestionDetail(BaseModel):
    id: int
    question_order: int
    question_text: str
    source: str
    analysis: Optional[AnswerAnalysisDetail] = None

    model_config = ConfigDict(from_attributes=True)

class SessionReportDetail(BaseModel):
    id: int
    session_id: int
    avg_pace_wpm: Optional[float] = None
    total_filler_count: Optional[int] = None
    avg_confidence_score: Optional[float] = None
    total_pause_count: Optional[int] = None
    metrics_breakdown: Optional[Dict[str, Any]] = None
    summary_text: Optional[str] = None
    generated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class HistorySessionDetailResponse(BaseModel):
    session_id: int
    mode: str
    domain: Optional[str] = None
    status: str
    started_at: datetime
    ended_at: Optional[datetime] = None
    questions: List[SessionQuestionDetail]
    report: Optional[SessionReportDetail] = None

    model_config = ConfigDict(from_attributes=True)

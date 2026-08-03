from pydantic import BaseModel, model_validator, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime

class SessionCreateRequest(BaseModel):
    mode: Literal['scripted_own', 'scripted_bank', 'live_adaptive']
    domain: Optional[str] = None
    questions: Optional[List[str]] = None
    question_count: Optional[int] = None

    @model_validator(mode='after')
    def validate_mode_requirements(self) -> 'SessionCreateRequest':
        if self.mode == 'scripted_own':
            if not self.questions or len(self.questions) == 0:
                raise ValueError("The 'questions' list is required and cannot be empty for 'scripted_own' mode.")
        elif self.mode == 'scripted_bank':
            if self.question_count is None or self.question_count <= 0:
                raise ValueError("The 'question_count' must be a positive integer for 'scripted_bank' mode.")
        return self

class QuestionDetail(BaseModel):
    question_id: Optional[int] = None
    text: Optional[str] = None
    order: Optional[int] = None       # added to show question order in the bank

class SessionCreateResponse(BaseModel):
    session_id: int
    mode: str
    domain: Optional[str] = None
    status: str
    question_bank: Optional[List[QuestionDetail]] = None   # <-- added
    first_question: Optional[QuestionDetail] = None

class NextQuestionResponse(BaseModel):
    question_id: Optional[int] = None
    text: Optional[str] = None
    question_order: Optional[int] = None
    message: Optional[str] = None

class SessionReportResponse(BaseModel):
    id: int
    session_id: int
    avg_pace_wpm: Optional[float] = None
    total_filler_count: Optional[int] = None
    avg_confidence_score: Optional[float] = None
    total_pause_count: Optional[int] = None
    metrics_breakdown: Optional[dict] = None
    summary_text: Optional[str] = None
    generated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class SessionEndResponse(BaseModel):
    session_id: int
    status: str
    report: Optional[SessionReportResponse] = None
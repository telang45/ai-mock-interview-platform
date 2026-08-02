from pydantic import BaseModel, ConfigDict
from typing import Optional, Dict, Any

class EligibilityResponse(BaseModel):
    eligible: bool
    completed_session_count: int

    model_config = ConfigDict(from_attributes=True)

class ComparisonRequest(BaseModel):
    session_id_a: int
    session_id_b: int

class ComparisonMetrics(BaseModel):
    avg_pace_wpm: Optional[float] = None
    total_filler_count: Optional[int] = None
    avg_confidence_score: Optional[float] = None
    total_pause_count: Optional[int] = None
    metrics_breakdown: Optional[Dict[str, Any]] = None
    summary_text: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class ComparisonResponse(BaseModel):
    comparison_id: int
    session_a_metrics: ComparisonMetrics
    session_b_metrics: ComparisonMetrics
    llm_insight: str

    model_config = ConfigDict(from_attributes=True)

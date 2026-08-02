from pydantic import BaseModel, ConfigDict
from typing import List, Optional

class ConfidenceTrendItem(BaseModel):
    session_id: int
    date: str
    avg_confidence: Optional[float] = None

    model_config = ConfigDict(from_attributes=True)

class FillerTrendItem(BaseModel):
    session_id: int
    date: str
    total_fillers: Optional[int] = None

    model_config = ConfigDict(from_attributes=True)

class PaceTrendItem(BaseModel):
    session_id: int
    date: str
    avg_pace: Optional[float] = None

    model_config = ConfigDict(from_attributes=True)

class DashboardResponse(BaseModel):
    confidence_trend: List[ConfidenceTrendItem]
    filler_trend: List[FillerTrendItem]
    pace_trend: List[PaceTrendItem]

    model_config = ConfigDict(from_attributes=True)

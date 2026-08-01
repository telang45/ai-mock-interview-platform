from sqlalchemy import Column, Integer, Numeric, DateTime, text, ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from app.core.database import Base

class SessionReport(Base):
    __tablename__ = "session_reports"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, unique=True)
    avg_pace_wpm = Column(Numeric(6, 2), nullable=True)
    total_filler_count = Column(Integer, nullable=True)
    avg_confidence_score = Column(Numeric(5, 4), nullable=True)
    total_pause_count = Column(Integer, nullable=True)
    metrics_breakdown = Column(JSONB, nullable=True)
    summary_text = Column(String, nullable=True)
    generated_at = Column(DateTime(timezone=True), nullable=False, server_default=text("now()"))

    # Relationships
    session = relationship("Session")

from sqlalchemy import Column, Integer, Numeric, DateTime, text, ForeignKey, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from app.core.database import Base

class AnswerAnalysis(Base):
    __tablename__ = "answer_analysis"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False)
    session_question_id = Column(Integer, ForeignKey("session_questions.id", ondelete="CASCADE"), nullable=False)
    filler_words = Column(JSONB, nullable=True)
    pace_wpm = Column(Numeric(6, 2), nullable=True)
    pause_count = Column(Integer, nullable=True)
    long_pause_seconds = Column(Numeric(6, 2), nullable=True)
    repeated_words = Column(JSONB, nullable=True)
    inappropriate_words = Column(JSONB, nullable=True)
    facial_expression = Column(JSONB, nullable=True)
    delivery_feedback = Column(JSONB, nullable=True)
    content_feedback = Column(Text, nullable=True)
    answered_at = Column(DateTime(timezone=True), nullable=False, server_default=text("now()"))

    # Relationships
    session = relationship("Session")
    session_question = relationship("SessionQuestion")

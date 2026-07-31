from sqlalchemy import Column, Integer, String, DateTime, text, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from app.core.database import Base

class SessionQuestion(Base):
    __tablename__ = "session_questions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False)
    question_order = Column(Integer, nullable=False)
    question_text = Column(String, nullable=False)
    source = Column(String(20), nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=text("now()"))

    # Relationship to session
    session = relationship("Session", back_populates="questions")

    __table_args__ = (
        UniqueConstraint("session_id", "question_order", name="uq_session_question_order"),
    )

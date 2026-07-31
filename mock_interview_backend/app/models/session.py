from sqlalchemy import Column, Integer, String, DateTime, text, ForeignKey
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from app.core.database import Base

class Session(Base):
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    mode = Column(String(30), nullable=False)
    domain = Column(String(100), nullable=True)
    status = Column(String(20), nullable=False, server_default=text("'in_progress'"))
    question_bank = Column(JSONB, nullable=True)
    conversation_context = Column(JSONB, nullable=True)
    started_at = Column(DateTime(timezone=True), nullable=False, server_default=text("now()"))
    ended_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=text("now()"))

    # Relationships
    questions = relationship("SessionQuestion", back_populates="session", cascade="all, delete-orphan")

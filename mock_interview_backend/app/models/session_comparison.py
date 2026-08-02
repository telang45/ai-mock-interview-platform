from sqlalchemy import Column, Integer, ForeignKey, String, DateTime, text
from app.core.database import Base

class SessionComparison(Base):
    __tablename__ = "session_comparisons"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    session_id_a = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False)
    session_id_b = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False)
    llm_insight = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=text("now()"))

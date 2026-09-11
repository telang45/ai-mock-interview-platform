from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy import text
from sqlalchemy.orm import declarative_base
from app.core.config import settings

# Create async engine
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=True,
    future=True
)

# Async session factory
SessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False
)

# Declarative base for models
Base = declarative_base()

# Async generator to yield AsyncSession for dependency injection
async def get_db() -> AsyncSession:
    async with SessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()

# Initialize database tables
async def init_db() -> None:
    async with engine.begin() as conn:
        # Import models here to ensure they are registered on Base
        from app.models.user import User
        from app.models.session import Session
        from app.models.session_question import SessionQuestion
        from app.models.answer_analysis import AnswerAnalysis
        from app.models.session_report import SessionReport
        from app.models.session_comparison import SessionComparison
        await conn.run_sync(Base.metadata.create_all)

        # Migrate a legacy JSONB content_feedback column to TEXT for databases
        # created before content_feedback became a plain string. Safe to run
        # when the column is already TEXT or absent.
        try:
            await conn.execute(text(
                "ALTER TABLE answer_analysis ALTER COLUMN content_feedback TYPE TEXT USING content_feedback::text"
            ))
        except Exception:
            pass



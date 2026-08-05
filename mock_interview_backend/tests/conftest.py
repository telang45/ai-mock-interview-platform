import os
import urllib.parse
import asyncio

# Override DATABASE_URL before importing any app module
original_db_url = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://postgres:Telang@789@localhost:5432/mock_interview_db"
)
# URL-encode password if needed
try:
    scheme, rest = original_db_url.split("://", 1)
    user_pass, host_db = rest.rsplit("@", 1)
    if ":" in user_pass:
        user, password = user_pass.split(":", 1)
        if "%" not in password:
            password = urllib.parse.quote_plus(password)
        original_db_url = f"{scheme}://{user}:{password}@{host_db}"
except Exception:
    pass

base_url, db_name = original_db_url.rsplit("/", 1)
test_db_url = f"{base_url}/mock_interview_test_db"
os.environ["DATABASE_URL"] = test_db_url

import pytest
from httpx import AsyncClient, ASGITransport
from sqlalchemy import text, delete, select
from sqlalchemy.ext.asyncio import create_async_engine

from app.main import app
from app.core.database import Base, engine, SessionLocal
from app.models.user import User
from app.models.session import Session
from app.models.session_question import SessionQuestion
from app.models.answer_analysis import AnswerAnalysis
from app.models.session_report import SessionReport
from app.models.session_comparison import SessionComparison

# ── session‑scoped database setup / teardown ─────────────────
@pytest.fixture(scope="session", autouse=True)
async def manage_test_db():
    """Create the test database (if needed) and all tables once per session."""
    admin_url = f"{base_url}/postgres"
    admin_engine = create_async_engine(admin_url, isolation_level="AUTOCOMMIT")
    async with admin_engine.connect() as conn:
        try:
            await conn.execute(text("CREATE DATABASE mock_interview_test_db"))
        except Exception:
            pass
    await admin_engine.dispose()

    # Create tables in the test database
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    yield  # tests run here

    # Teardown – drop tables and close connections
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()

# ── per‑test database session (auto‑cleanup) ─────────────────
@pytest.fixture
async def db():
    async with SessionLocal() as session:
        yield session
        # Rollback any uncommitted changes (keeps DB clean for next test)
        await session.rollback()

# ── default test user ────────────────────────────────────────
@pytest.fixture
async def test_user(db):
    stmt = select(User).where(User.email == "test_default_user@example.com")
    res = await db.execute(stmt)
    user = res.scalars().first()
    if not user:
        user = User(
            email="test_default_user@example.com",
            password="testpassword123",
            name="Default Test User"
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
    return user

# ── async HTTP client with the test user header ───────────────
@pytest.fixture
async def client(test_user):
    headers = {"X-User-ID": str(test_user.id)}
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test", headers=headers) as ac:
        yield ac
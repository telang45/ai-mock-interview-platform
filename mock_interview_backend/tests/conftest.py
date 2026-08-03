import os
import asyncio
import urllib.parse
from sqlalchemy import text, delete, select
from sqlalchemy.ext.asyncio import create_async_engine

# Read and override DATABASE_URL before importing app modules
original_db_url = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://postgres:Telang@789@localhost:5432/mock_interview_db"
)

# Parse and clean URL-encode password if needed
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

# Now import app modules and pytest
import pytest
from httpx import AsyncClient
from app.main import app
from app.core.database import Base, engine, SessionLocal
from app.models.user import User
from app.models.session import Session
from app.models.session_question import SessionQuestion
from app.models.answer_analysis import AnswerAnalysis
from app.models.session_report import SessionReport
from app.models.session_comparison import SessionComparison

@pytest.fixture(scope="session", autouse=True)
def run_db_setup():
    # Run the setup synchronously using a separate event loop
    async def setup():
        # 1. Create database if not exists
        admin_url = f"{base_url}/postgres"
        admin_engine = create_async_engine(admin_url, isolation_level="AUTOCOMMIT")
        async with admin_engine.connect() as conn:
            try:
                await conn.execute(text("CREATE DATABASE mock_interview_test_db"))
            except Exception:
                pass
        await admin_engine.dispose()

        # 2. Create tables
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.drop_all)
            await conn.run_sync(Base.metadata.create_all)
        
        # Dispose engine connections immediately to clear connection pool
        await engine.dispose()

    asyncio.run(setup())
    yield
    
    async def teardown():
        await engine.dispose()
    asyncio.run(teardown())

@pytest.fixture
async def db(anyio_backend):
    async with SessionLocal() as session:
        yield session
        # Cleanup database rows after the test using the same session
        try:
            await session.execute(delete(SessionComparison))
            await session.execute(delete(SessionReport))
            await session.execute(delete(AnswerAnalysis))
            await session.execute(delete(SessionQuestion))
            await session.execute(delete(Session))
            await session.execute(delete(User))
            await session.commit()
        except Exception:
            await session.rollback()
            raise

@pytest.fixture
async def test_user(db, anyio_backend):
    stmt = select(User).where(User.email == "test_default_user@example.com")
    res = await db.execute(stmt)
    user = res.scalars().first()
    if not user:
        user = User(email="test_default_user@example.com", password="testpassword123", name="Default Test User")
        db.add(user)
        await db.commit()
        await db.refresh(user)
    return user

@pytest.fixture
async def client(test_user, anyio_backend):
    headers = {"X-User-ID": str(test_user.id)}
    async with AsyncClient(app=app, base_url="http://test", headers=headers) as ac:
        yield ac

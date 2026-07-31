import pytest
from httpx import AsyncClient
from app.main import app
from app.core.database import SessionLocal, engine
from sqlalchemy import delete
from app.models.user import User

TEST_EMAIL = "test_auth_flow_user_999@example.com"
TEST_PASSWORD = "testpassword123"
TEST_NAME = "Test User Auth"

@pytest.fixture
def anyio_backend():
    return "asyncio"

@pytest.fixture(autouse=True)
async def cleanup(anyio_backend):
    # Setup - delete test user if exists
    async with SessionLocal() as db:
        await db.execute(delete(User).where(User.email == TEST_EMAIL))
        await db.commit()
    yield
    # Teardown - delete test user and dispose engine connections to prevent socket errors on loop close
    async with SessionLocal() as db:
        await db.execute(delete(User).where(User.email == TEST_EMAIL))
        await db.commit()
    await engine.dispose()

@pytest.mark.anyio
async def test_auth_workflow():
    async with AsyncClient(app=app, base_url="http://test") as ac:
        # 1. Test Root Endpoint
        response = await ac.get("/")
        assert response.status_code == 200
        assert response.json() == {"message": "Mock Interview Backend is running"}

        # 2. Test User Registration
        reg_payload = {
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD,
            "name": TEST_NAME
        }
        response = await ac.post("/auth/register", json=reg_payload)
        assert response.status_code == 201
        data = response.json()
        assert data["email"] == TEST_EMAIL
        assert data["name"] == TEST_NAME
        assert "user_id" in data
        user_id = data["user_id"]
        assert isinstance(user_id, int)

        # 3. Test Conflict Registration
        response = await ac.post("/auth/register", json=reg_payload)
        assert response.status_code == 409
        assert response.json()["detail"] == "Email already registered"

        # 4. Test Login Success
        login_payload = {
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD
        }
        response = await ac.post("/auth/login", json=login_payload)
        assert response.status_code == 200
        login_data = response.json()
        assert login_data["user_id"] == user_id

        # 5. Test Login Failure (Wrong password)
        login_payload_fail = {
            "email": TEST_EMAIL,
            "password": "wrongpassword"
        }
        response = await ac.post("/auth/login", json=login_payload_fail)
        assert response.status_code == 401

        # 6. Test Login Failure (Non-existent user)
        login_payload_nonexistent = {
            "email": "nonexistent@example.com",
            "password": "somepassword"
        }
        response = await ac.post("/auth/login", json=login_payload_nonexistent)
        assert response.status_code == 401

@pytest.mark.anyio
async def test_dependency_get_current_user_id():
    # Setup: Create a test user in DB to verify dependency works
    async with SessionLocal() as db:
        test_user = User(email=TEST_EMAIL, password=TEST_PASSWORD, name=TEST_NAME)
        db.add(test_user)
        await db.commit()
        await db.refresh(test_user)
        user_id = test_user.id

    from fastapi import Depends
    from app.core.deps import get_current_user_id

    # Create a dummy endpoint on app just for dependency testing
    if not any(route.path == "/test-protected-route" for route in app.routes):
        @app.get("/test-protected-route")
        async def protected_route(current_user_id: int = Depends(get_current_user_id)):
            return {"user_id": current_user_id}

    async with AsyncClient(app=app, base_url="http://test") as ac:
        # Test missing header
        response = await ac.get("/test-protected-route")
        assert response.status_code == 401
        assert response.json()["detail"] == "Missing X-User-ID header"

        # Test invalid header format (non-integer)
        response = await ac.get("/test-protected-route", headers={"X-User-ID": "not-an-int"})
        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid X-User-ID header format"

        # Test invalid header format (negative integer)
        response = await ac.get("/test-protected-route", headers={"X-User-ID": "-5"})
        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid X-User-ID header format"

        # Test user not found in DB
        response = await ac.get("/test-protected-route", headers={"X-User-ID": "999999"})
        assert response.status_code == 401
        assert response.json()["detail"] == "User not found"

        # Test success with valid header
        response = await ac.get("/test-protected-route", headers={"X-User-ID": str(user_id)})
        assert response.status_code == 200
        assert response.json() == {"user_id": user_id}

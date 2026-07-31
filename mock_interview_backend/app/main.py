from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.core.database import init_db
from app.routers.auth import router as auth_router
from app.routers.sessions import router as sessions_router
from app.routers.answers import router as answers_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Call init_db on startup to ensure tables are created
    await init_db()
    yield

app = FastAPI(title="Mock Interview Backend", lifespan=lifespan)

# Include routers
app.include_router(auth_router)
app.include_router(sessions_router)
app.include_router(answers_router)

@app.get("/")
async def root():
    return {"message": "Mock Interview Backend is running"}


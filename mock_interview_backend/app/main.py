from contextlib import asynccontextmanager
import json
from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from app.core.database import init_db
from app.routers.auth import router as auth_router
from app.routers.sessions import router as sessions_router
from app.routers.answers import router as answers_router
from app.routers.dashboard import router as dashboard_router
from app.routers.history import router as history_router
from app.routers.comparison import router as comparison_router
from app.memory.session_store import session_store



@asynccontextmanager
async def lifespan(app: FastAPI):
    # Call init_db on startup to ensure tables are created
    await init_db()
    yield

app = FastAPI(title="Mock Interview Backend", lifespan=lifespan)

# Allow the Next.js frontend (localhost:3000) to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000", "http://127.0.0.1:3000",
        "http://localhost:5173", "http://127.0.0.1:5173",
        "http://localhost:3001", "http://127.0.0.1:3001",
        "http://localhost:8080", "http://127.0.0.1:8080",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


from fastapi.responses import JSONResponse
from app.llm.client import LLMServiceError

@app.exception_handler(LLMServiceError)
async def llm_service_error_handler(request: Request, exc: LLMServiceError):
    return JSONResponse(
        status_code=503,
        content={"detail": str(exc)}
    )

# Include routers
app.include_router(auth_router)
app.include_router(sessions_router)
app.include_router(answers_router)
app.include_router(dashboard_router)
app.include_router(history_router)
app.include_router(comparison_router)



@app.get("/")
async def root():
    return {"message": "Mock Interview Backend is running"}


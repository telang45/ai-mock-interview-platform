from contextlib import asynccontextmanager
import json
from fastapi import FastAPI, Request, Response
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

@app.middleware("http")
async def intercept_session_creation(request: Request, call_next):
    response = await call_next(request)
    if (request.url.path == "/sessions" or request.url.path == "/sessions/") and request.method == "POST" and response.status_code == 201:
        if hasattr(response, "body_iterator"):
            body = b""
            async for chunk in response.body_iterator:
                body += chunk
        else:
            body = getattr(response, "body", b"")

        try:
            data = json.loads(body.decode("utf-8"))
            if data.get("mode") == "live_adaptive":
                session_id = data.get("session_id")
                domain = data.get("domain")
                first_q_obj = data.get("first_question") or {}
                first_question = first_q_obj.get("text")
                session_store.init_session(session_id, domain, first_question)
        except Exception:
            pass

        return Response(
            content=body,
            status_code=response.status_code,
            headers=dict(response.headers),
            media_type=response.media_type
        )
    return response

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


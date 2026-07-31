from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.schemas.auth import UserRegisterRequest, UserLoginRequest, UserResponse
from app.services.auth_service import register_user, login_user

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(data: UserRegisterRequest, db: AsyncSession = Depends(get_db)):
    return await register_user(db=db, data=data)

@router.post("/login", status_code=status.HTTP_200_OK)
async def login(data: UserLoginRequest, db: AsyncSession = Depends(get_db)):
    user_id = await login_user(db=db, data=data)
    return {"user_id": user_id}

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status
from app.models.user import User
from app.schemas.auth import UserRegisterRequest, UserLoginRequest, UserResponse

async def register_user(db: AsyncSession, data: UserRegisterRequest) -> UserResponse:
    # Check if email is already registered
    stmt = select(User).where(User.email == data.email)
    result = await db.execute(stmt)
    existing_user = result.scalars().first()
    
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered"
        )
    
    # Create new user with plaintext password
    new_user = User(
        email=data.email,
        password=data.password,
        name=data.name
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    
    return UserResponse(
        user_id=new_user.id,
        email=new_user.email,
        name=new_user.name
    )

async def login_user(db: AsyncSession, data: UserLoginRequest) -> int:
    # Fetch user by email
    stmt = select(User).where(User.email == data.email)
    result = await db.execute(stmt)
    user = result.scalars().first()
    
    # Check if user exists and passwords match directly (plaintext)
    if not user or user.password != data.password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    return user.id

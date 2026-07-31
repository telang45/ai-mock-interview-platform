from fastapi import Request, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.models.user import User

async def get_current_user_id(request: Request, db: AsyncSession = Depends(get_db)) -> int:
    user_id_str = request.headers.get("X-User-ID")
    if not user_id_str:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing X-User-ID header"
        )
    
    try:
        user_id = int(user_id_str)
        if user_id <= 0:
            raise ValueError()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid X-User-ID header format"
        )
    
    # Check user existence in database
    stmt = select(User.id).where(User.id == user_id)
    result = await db.execute(stmt)
    db_user_id = result.scalars().first()
    
    if not db_user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )
    
    return user_id

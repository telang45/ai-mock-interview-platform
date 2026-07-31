from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional

class UserRegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: Optional[str] = None

class UserLoginRequest(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    user_id: int
    email: str
    name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

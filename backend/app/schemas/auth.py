from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional

class UserRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(..., pattern=r'^\+?[\d\s\-]{9,20}$')  # Relaxed for spaces/hyhpens/country codes
    password: str = Field(..., min_length=8)  # Minimum 8 characters
    role: str = Field(default="user") # 'user' or 'agent'

class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)

class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    phone: str
    role: str
    is_active: bool
    commission_rate: float = 10.0
    gender: Optional[str] = None
    age: Optional[int] = None
    wallet_balance: float = 0.0

    model_config = {
        "from_attributes": True
    }

class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=100)
    phone: Optional[str] = Field(None, pattern=r'^\+?[\d\s\-]{9,20}$')
    gender: Optional[str] = None
    age: Optional[int] = None

    model_config = {
        "from_attributes": True
    }

class AgentUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=100)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, pattern=r'^\+?[\d\s\-]{9,20}$')
    commission_rate: Optional[float] = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
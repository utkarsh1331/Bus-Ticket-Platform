from passlib.context import CryptContext
from datetime import datetime, timedelta
import jwt
from app.config import settings

PWD_CONTEXT = CryptContext(schemes=["bcrypt"], deprecated="auto")

class AuthService:
    @staticmethod
    def create_token(data: dict):
        expire = datetime.utcnow() + timedelta(minutes=30)  # Reduced from 1440 to 30 minutes
        to_encode = data.copy()
        to_encode.update({"exp": expire})
        # Using SECRET_KEY from .env
        return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

    @staticmethod
    def hash_password(password: str):
        return PWD_CONTEXT.hash(password)

    @staticmethod
    def verify_password(plain_password, hashed_password):
        return PWD_CONTEXT.verify(plain_password, hashed_password)
from sqlalchemy import Column, Integer, String, Enum, DateTime, Boolean, func, Float
from sqlalchemy.orm import relationship
import enum
from ..database import Base

class UserRole(str, enum.Enum):
    ADMIN = "admin"
    USER = "user"
    AGENT = "agent"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    phone = Column(String(20), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    
    # Role-Based Access
    role = Column(String(20), default=UserRole.USER)
    
    # Account status (useful if you want to ban/verify users later)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Profile Info
    gender = Column(String(20), nullable=True)
    age = Column(Integer, nullable=True)
    
    # Financials
    wallet_balance = Column(Float, default=0.0)    
    # Financials for Agents
    commission_rate = Column(Float, default=10.0, server_default="10.0") # Percentage

    # Relationships
    buses = relationship("BusMaster", back_populates="operator")
    bookings = relationship("Booking", back_populates="user")
    wallet_transactions = relationship("WalletTransaction", back_populates="user")

    def __repr__(self):
        return f"<User {self.email} - Role: {self.role}>"
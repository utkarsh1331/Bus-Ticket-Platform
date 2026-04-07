from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Enum, func
from sqlalchemy.orm import relationship
import enum
from datetime import datetime
from ..database import Base

class TransactionType(str, enum.Enum):
    TOPUP = "topup"
    BOOKING_PAYMENT = "booking_payment"
    REFUND = "refund"

class WalletTransaction(Base):
    __tablename__ = "wallet_transactions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    amount = Column(Float, nullable=False)
    transaction_type = Column(Enum(TransactionType), nullable=False)
    description = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="wallet_transactions")

class PayoutStatus(str, enum.Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"

class CommissionLedger(Base):
    __tablename__ = "commission_ledger"

    id = Column(Integer, primary_key=True, index=True)
    agent_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    booking_id = Column(Integer, ForeignKey("bookings.id"), nullable=False)
    
    total_booking_amount = Column(Float, nullable=False)
    commission_earned = Column(Float, nullable=False)
    commission_percentage = Column(Float, nullable=False)
    
    # Status to track if this has been paid out to agent
    is_settled = Column(Enum(PayoutStatus), default=PayoutStatus.PENDING)
    settlement_id = Column(Integer, ForeignKey("payout_history.id"), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    agent = relationship("User")
    booking = relationship("Booking")
    payout = relationship("AgentPayout", back_populates="commissions")

class AgentPayout(Base):
    __tablename__ = "payout_history"

    id = Column(Integer, primary_key=True, index=True)
    agent_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    amount = Column(Float, nullable=False)
    status = Column(Enum(PayoutStatus), default=PayoutStatus.COMPLETED) # Usually auto-completed in dummy setup
    
    transaction_id = Column(String(100), unique=True)
    processed_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    agent = relationship("User")
    commissions = relationship("CommissionLedger", back_populates="payout")

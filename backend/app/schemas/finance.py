from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import List, Optional
from enum import Enum

class WalletTransactionResponse(BaseModel):
    id: int
    user_id: int
    amount: float
    transaction_type: str
    description: Optional[str] = None
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class WalletTopupRequest(BaseModel):
    amount: float
    payment_id: Optional[str] = "dummy_topup_id"

class CommissionLedgerResponse(BaseModel):
    id: int
    agent_id: int
    booking_id: int
    total_booking_amount: float
    commission_earned: float
    commission_percentage: float
    is_settled: str
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class AgentPayoutResponse(BaseModel):
    id: int
    agent_id: int
    amount: float
    status: str
    transaction_id: str
    processed_at: datetime
    
    model_config = ConfigDict(from_attributes=True)

class CommissionSummary(BaseModel):
    total_earned: float
    total_settled: float
    pending_settlement: float
    commission_rate: float

class AdminStatsResponse(BaseModel):
    total_revenue: float
    total_commission: float
    total_payouts: float
    total_users: int
    total_agents: int
    total_bookings: int

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func, update, case
from sqlalchemy.orm import joinedload
from typing import List
import uuid

from ..database import get_db
from ..models.user import User, UserRole
from ..models.finance import CommissionLedger, AgentPayout, PayoutStatus, WalletTransaction, TransactionType
from ..models.booking import Booking
from ..schemas.finance import CommissionLedgerResponse, AgentPayoutResponse, CommissionSummary, AdminStatsResponse, WalletTopupRequest, WalletTransactionResponse
from .dependencies import get_current_user

router = APIRouter(prefix="/finance", tags=["Finance"])

@router.post("/wallet/topup", response_model=WalletTransactionResponse)
async def topup_wallet(topup_data: WalletTopupRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if topup_data.amount <= 0:
        raise HTTPException(status_code=400, detail="Amount must be positive")
        
    # Atomic update for balance
    await db.execute(
        update(User)
        .where(User.id == current_user.id)
        .values(wallet_balance=User.wallet_balance + topup_data.amount)
    )
    
    txn = WalletTransaction(
        user_id=current_user.id,
        amount=topup_data.amount,
        transaction_type=TransactionType.TOPUP,
        description=f"Wallet Top-up via {topup_data.payment_id}"
    )
    
    db.add(txn)
    await db.commit()
    await db.refresh(txn)
    return txn

@router.get("/wallet/history", response_model=List[WalletTransactionResponse])
async def get_wallet_history(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    stmt = select(WalletTransaction).filter(WalletTransaction.user_id == current_user.id).order_by(WalletTransaction.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()

@router.get("/agent/summary", response_model=CommissionSummary)
async def get_agent_summary(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.AGENT:
        raise HTTPException(status_code=403, detail="Only agents can access their financial summary")
    
    # Calculate totals
    stmt = select(
        func.sum(CommissionLedger.commission_earned).label("total_earned"),
        func.sum(case((CommissionLedger.is_settled == PayoutStatus.COMPLETED, CommissionLedger.commission_earned), else_=0)).label("total_settled")
    ).filter(CommissionLedger.agent_id == current_user.id)
    
    result = await db.execute(stmt)
    row = result.first()
    
    total_earned = 0.0
    total_settled = 0.0
    
    if row:
        total_earned = float(row.total_earned or 0.0)
        total_settled = float(row.total_settled or 0.0)
    
    return CommissionSummary(
        total_earned=total_earned,
        total_settled=total_settled,
        pending_settlement=total_earned - total_settled,
        commission_rate=current_user.commission_rate
    )

@router.get("/agent/ledgers", response_model=List[CommissionLedgerResponse])
async def get_agent_ledgers(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.AGENT:
        raise HTTPException(status_code=403, detail="Forbidden")
    
    stmt = select(CommissionLedger).filter(CommissionLedger.agent_id == current_user.id).order_by(CommissionLedger.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()

# ADMIN ENDPOINTS
@router.get("/admin/ledgers", response_model=List[CommissionLedgerResponse])
async def get_all_ledgers(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin only")
    
    stmt = select(CommissionLedger).order_by(CommissionLedger.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()

@router.post("/admin/settle/{agent_id}", response_model=AgentPayoutResponse)
async def settle_agent_commissions(agent_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin only")
    
    # 1. Find all pending ledgers for this agent
    stmt = select(CommissionLedger).filter(
        CommissionLedger.agent_id == agent_id,
        CommissionLedger.is_settled == PayoutStatus.PENDING
    )
    result = await db.execute(stmt)
    pending_ledgers = result.scalars().all()
    
    if not pending_ledgers:
        raise HTTPException(status_code=400, detail="No pending commissions for this agent")
    
    total_amount = sum(l.commission_earned for l in pending_ledgers)
    
    # 2. Create Payout record
    payout = AgentPayout(
        agent_id=agent_id,
        amount=total_amount,
        status=PayoutStatus.COMPLETED,
        transaction_id=f"TXN-{uuid.uuid4().hex[:12].upper()}"
    )
    db.add(payout)
    await db.flush()
    
    # 3. Update ledgers to settled
    for ledger in pending_ledgers:
        ledger.is_settled = PayoutStatus.COMPLETED
        ledger.settlement_id = payout.id
    
    await db.commit()
    await db.refresh(payout)
    return payout
@router.get("/admin/stats", response_model=AdminStatsResponse)
async def get_platform_stats(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin only")
    
    # Financial aggregate
    total_rev_stmt = select(func.sum(Booking.total_price)).filter(Booking.payment_status == "paid")
    total_comm_stmt = select(func.sum(CommissionLedger.commission_earned))
    total_payout_stmt = select(func.sum(AgentPayout.amount))
    
    rev_res = await db.execute(total_rev_stmt)
    comm_res = await db.execute(total_comm_stmt)
    payout_res = await db.execute(total_payout_stmt)
    
    # Counts
    user_count = await db.execute(select(func.count(User.id)).filter(User.role == UserRole.USER))
    agent_count = await db.execute(select(func.count(User.id)).filter(User.role == UserRole.AGENT))
    booking_count = await db.execute(select(func.count(Booking.id)))
    
    return AdminStatsResponse(
        total_revenue=rev_res.scalar() or 0.0,
        total_commission=comm_res.scalar() or 0.0,
        total_payouts=payout_res.scalar() or 0.0,
        total_users=user_count.scalar() or 0,
        total_agents=agent_count.scalar() or 0,
        total_bookings=booking_count.scalar() or 0
    )

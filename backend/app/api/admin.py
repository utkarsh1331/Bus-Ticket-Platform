from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List
from ..database import get_db
from ..models.user import User, UserRole
from ..schemas.auth import UserResponse, UserRegister, AgentUpdate
from ..services.security import get_password_hash
from .dependencies import get_current_admin
from ..models.master import TripSchedule, BusMaster, RouteMaster, CityMaster
from ..models.booking import Booking, BookingStatus, Traveller
from sqlalchemy.orm import selectinload, joinedload
from sqlalchemy import func

router = APIRouter(prefix="/admin", tags=["Admin"])

@router.get("/agents", response_model=List[UserResponse])
async def list_agents(db: AsyncSession = Depends(get_db), current_admin: User = Depends(get_current_admin)):
    result = await db.execute(select(User).filter(User.role == UserRole.AGENT.value))
    agents = result.scalars().all()
    return agents

@router.get("/users", response_model=List[UserResponse])
async def list_users(db: AsyncSession = Depends(get_db), current_admin: User = Depends(get_current_admin)):
    result = await db.execute(select(User).filter(User.role == UserRole.USER.value))
    users = result.scalars().all()
    return users

@router.post("/agents", response_model=UserResponse)
async def create_agent(agent_data: UserRegister, db: AsyncSession = Depends(get_db), current_admin: User = Depends(get_current_admin)):
    # Check if user already exists
    result = await db.execute(select(User).filter(User.email == agent_data.email))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Email already registered")
        
    # Create new agent (always set role to agent)
    new_agent = User(
        full_name=agent_data.full_name,
        email=agent_data.email,
        phone=agent_data.phone,
        hashed_password=get_password_hash(agent_data.password),
        role=UserRole.AGENT,
        is_active=True # Active by default when created by admin
    )
    
    db.add(new_agent)
    await db.commit()
    await db.refresh(new_agent)
    return new_agent

@router.patch("/agents/{agent_id}/status", response_model=UserResponse)
async def toggle_agent_status(agent_id: int, is_active: bool, db: AsyncSession = Depends(get_db), current_admin: User = Depends(get_current_admin)):
    result = await db.execute(select(User).filter(User.id == agent_id, User.role == UserRole.AGENT))
    agent = result.scalars().first()
    
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
        
    agent.is_active = is_active
    await db.commit()
    await db.refresh(agent)
    return agent

@router.patch("/agents/{agent_id}", response_model=UserResponse)
async def update_agent(agent_id: int, update_data: AgentUpdate, db: AsyncSession = Depends(get_db), current_admin: User = Depends(get_current_admin)):
    result = await db.execute(select(User).filter(User.id == agent_id, User.role == UserRole.AGENT))
    agent = result.scalars().first()
    
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
        
    patch_data = update_data.model_dump(exclude_unset=True)
    for key, value in patch_data.items():
        setattr(agent, key, value)
        
    await db.commit()
    await db.refresh(agent)
    return agent

@router.get("/fleet-history")
async def get_fleet_history(db: AsyncSession = Depends(get_db), current_admin: User = Depends(get_current_admin)):
    # 1. Query Trip Registry with joined network masters
    # Use explicit aggregation for collection sums and passenger counts
    stmt = (
        select(
            TripSchedule,
            func.count(Booking.id).label("booking_count"),
            func.sum(Booking.total_price).label("total_collection")
        )
        .outerjoin(Booking, (Booking.trip_id == TripSchedule.id) & (Booking.status == BookingStatus.CONFIRMED))
        .options(
            selectinload(TripSchedule.bus),
            selectinload(TripSchedule.route).selectinload(RouteMaster.origin),
            selectinload(TripSchedule.route).selectinload(RouteMaster.destination)
        )
        .group_by(TripSchedule.id)
        .order_by(TripSchedule.departure_time.desc())
    )
    
    result = await db.execute(stmt)
    history = []
    
    for row in result.all():
        trip, b_count, coll = row
        history.append({
            "id": trip.id,
            "bus_number": trip.bus.bus_number,
            "route_name": f"{trip.route.origin.name} → {trip.route.destination.name}",
            "travel_date": trip.departure_time.isoformat(),
            "departure_time": trip.departure_time.strftime("%H:%M") if trip.departure_time else "N/A",
            "booking_count": b_count,
            "total_collection": coll or 0.0,
            "bus_type": trip.bus.bus_type
        })
        
    return history

@router.get("/trip-manifest/{trip_id}")
async def get_trip_manifest(trip_id: int, db: AsyncSession = Depends(get_db), current_admin: User = Depends(get_current_admin)):
    stmt = (
        select(Booking)
        .options(
            selectinload(Booking.travellers),
            selectinload(Booking.pickup_city),
            selectinload(Booking.dropoff_city)
        )
        .filter(Booking.trip_id == trip_id, Booking.status == BookingStatus.CONFIRMED)
    )
    result = await db.execute(stmt)
    bookings = result.scalars().all()
    
    manifest = []
    for b in bookings:
        for t in b.travellers:
            manifest.append({
                "booking_id": b.id,
                "passenger_name": t.name,
                "gender": t.gender,
                "age": t.age,
                "seat_number": t.seat_number,
                "booked_at": b.created_at.isoformat(),
                "pickup": b.pickup_city.name if b.pickup_city else "Origin Depot",
                "dropoff": b.dropoff_city.name if b.dropoff_city else "Final Terminal"
            })
            
    return manifest

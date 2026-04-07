from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload, selectinload
from sqlalchemy import delete
from typing import List
from ..database import get_db
from ..models.user import User, UserRole
from ..models.master import BusMaster, TripSchedule, RouteMaster, RouteStop
from ..schemas.master import BusCreate, BusResponse, TripCreate, TripResponse, RouteResponse, BusUpdate, TripUpdate
from .dependencies import get_current_user

router = APIRouter(prefix="/agent/masters", tags=["Agent Masters"])

# Bus Management & Identity
@router.post("/buses", response_model=BusResponse)
async def create_bus(bus: BusCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.AGENT:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Restricted Access: Identity is not an Operator.")
    
    # Check if bus number already exists in global network
    stmt = select(BusMaster).filter(BusMaster.bus_number == bus.bus_number)
    result = await db.execute(stmt)
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Identity Conflict: Bus Number already registered in network.")
        
    new_bus = BusMaster(**bus.model_dump(), operator_id=current_user.id)
    db.add(new_bus)
    await db.commit()
    await db.refresh(new_bus)
    return new_bus

@router.get("/buses", response_model=List[BusResponse])
async def list_buses(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    stmt = select(BusMaster).filter(BusMaster.operator_id == current_user.id)
    result = await db.execute(stmt)
    return result.scalars().all()

@router.delete("/buses/{bus_id}", status_code=status.HTTP_204_NO_CONTENT)
async def retire_bus(bus_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    stmt = select(BusMaster).filter(BusMaster.id == bus_id, BusMaster.operator_id == current_user.id)
    result = await db.execute(stmt)
    bus = result.scalars().first()
    if not bus:
        raise HTTPException(status_code=404, detail="Entity not found or access restricted.")
    
    # Cannot delete if active trips exist
    trip_check = await db.execute(select(TripSchedule).filter(TripSchedule.bus_id == bus_id))
    if trip_check.scalars().first():
        raise HTTPException(status_code=400, detail="Logistics Conflict: Active trips scheduled for this coach.")
        
    await db.delete(bus)
    await db.commit()
    return None

@router.patch("/buses/{bus_id}", response_model=BusResponse)
async def update_bus(bus_id: int, bus_update: BusUpdate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    stmt = select(BusMaster).filter(BusMaster.id == bus_id, BusMaster.operator_id == current_user.id)
    result = await db.execute(stmt)
    bus = result.scalars().first()
    if not bus:
        raise HTTPException(status_code=404, detail="Coach not found.")
    
    update_data = bus_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(bus, key, value)
    
    await db.commit()
    await db.refresh(bus)
    return bus

# Trip Scheduling & Dispatch
@router.post("/trips", response_model=TripResponse)
async def schedule_departure(trip: TripCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Verify coach identity
    stmt = select(BusMaster).filter(BusMaster.id == trip.bus_id, BusMaster.operator_id == current_user.id)
    result = await db.execute(stmt)
    bus = result.scalars().first()
    if not bus:
        raise HTTPException(status_code=403, detail="Forbidden: Coach does not belong to your dispatcher profile.")
        
    new_trip = TripSchedule(**trip.model_dump())
    db.add(new_trip)
    await db.commit()
    
    # Reload with full logistics relations
    result = await db.execute(
        select(TripSchedule)
        .options(
            joinedload(TripSchedule.bus),
            joinedload(TripSchedule.route).options(
                joinedload(RouteMaster.origin),
                joinedload(RouteMaster.destination),
                selectinload(RouteMaster.stops).joinedload(RouteStop.city)
            )
        )
        .filter(TripSchedule.id == new_trip.id)
    )
    return result.scalars().unique().first()

@router.get("/trips", response_model=List[TripResponse])
async def list_dispatched_trips(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    bus_stmt = select(BusMaster.id).filter(BusMaster.operator_id == current_user.id)
    bus_res = await db.execute(bus_stmt)
    bus_ids = bus_res.scalars().all()
    if not bus_ids:
        return []
    
    stmt = (
        select(TripSchedule)
        .options(
            joinedload(TripSchedule.bus),
            joinedload(TripSchedule.route).options(
                joinedload(RouteMaster.origin),
                joinedload(RouteMaster.destination),
                selectinload(RouteMaster.stops).joinedload(RouteStop.city)
            )
        )
        .filter(TripSchedule.bus_id.in_(bus_ids))
        .order_by(TripSchedule.departure_time.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().unique().all()

@router.get("/routes", response_model=List[RouteResponse])
async def list_all_mapped_routes(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(RouteMaster).options(
            joinedload(RouteMaster.origin), 
            joinedload(RouteMaster.destination),
            selectinload(RouteMaster.stops).joinedload(RouteStop.city)
        )
    )
    return result.scalars().unique().all()

@router.patch("/trips/{trip_id}", response_model=TripResponse)
async def update_trip(trip_id: int, trip_update: TripUpdate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Verify ownership through bus
    bus_stmt = select(BusMaster.id).filter(BusMaster.operator_id == current_user.id)
    bus_res = await db.execute(bus_stmt)
    bus_ids = bus_res.scalars().all()
    
    stmt = select(TripSchedule).filter(TripSchedule.id == trip_id, TripSchedule.bus_id.in_(bus_ids))
    result = await db.execute(stmt)
    trip = result.scalars().first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found or restricted.")
    
    update_data = trip_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(trip, key, value)
    
    await db.commit()
    
    # Reload with full data
    result = await db.execute(
        select(TripSchedule)
        .options(
            joinedload(TripSchedule.bus),
            joinedload(TripSchedule.route).options(
                joinedload(RouteMaster.origin),
                joinedload(RouteMaster.destination),
                selectinload(RouteMaster.stops).joinedload(RouteStop.city)
            )
        )
        .filter(TripSchedule.id == trip_id)
    )
    return result.scalars().unique().first()

@router.delete("/trips/{trip_id}", status_code=status.HTTP_204_NO_CONTENT)
async def cancel_trip(trip_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    bus_stmt = select(BusMaster.id).filter(BusMaster.operator_id == current_user.id)
    bus_res = await db.execute(bus_stmt)
    bus_ids = bus_res.scalars().all()
    
    stmt = select(TripSchedule).filter(TripSchedule.id == trip_id, TripSchedule.bus_id.in_(bus_ids))
    result = await db.execute(stmt)
    trip = result.scalars().first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    
    await db.delete(trip)
    await db.commit()
    return None

@router.patch("/routes/{route_id}", response_model=RouteResponse)
async def update_route(route_id: int, route_update: dict, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    stmt = select(RouteMaster).filter(RouteMaster.id == route_id)
    result = await db.execute(stmt)
    route = result.scalars().first()
    if not route:
        raise HTTPException(status_code=404, detail="Route not found.")
    
    # Simple dict update for now
    for key, value in route_update.items():
        if hasattr(route, key):
            setattr(route, key, value)
    
    await db.commit()
    
    # Reload with full data
    result = await db.execute(
        select(RouteMaster)
        .options(
            joinedload(RouteMaster.origin), 
            joinedload(RouteMaster.destination),
            selectinload(RouteMaster.stops).joinedload(RouteStop.city)
        )
        .filter(RouteMaster.id == route_id)
    )
    return result.scalars().unique().first()

@router.delete("/routes/{route_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_route(route_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    stmt = select(RouteMaster).filter(RouteMaster.id == route_id)
    result = await db.execute(stmt)
    route = result.scalars().first()
    if not route:
        raise HTTPException(status_code=404, detail="Route not found.")
    
    # Check if trips depend on this route
    trip_check = await db.execute(select(TripSchedule).filter(TripSchedule.route_id == route_id))
    if trip_check.scalars().first():
        raise HTTPException(status_code=400, detail="Logistics Conflict: Active trips scheduled on this route.")
        
    await db.delete(route)
    await db.commit()
    return None

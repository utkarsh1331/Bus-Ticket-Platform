from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload, selectinload
from typing import List
from ..database import get_db
from ..models.user import User, UserRole
from ..models.master import CityMaster, RouteMaster, BusMaster, RouteStop, TripSchedule
from ..schemas.master import CityCreate, CityResponse, RouteCreate, RouteResponse, RouteStopResponse
from .dependencies import get_current_admin

router = APIRouter(prefix="/admin/masters", tags=["Admin Masters"])

# City Management
@router.post("/cities", response_model=CityResponse)
async def create_city(city: CityCreate, db: AsyncSession = Depends(get_db), admin: User = Depends(get_current_admin)):
    new_city = CityMaster(**city.model_dump())
    db.add(new_city)
    await db.commit()
    await db.refresh(new_city)
    return new_city

@router.get("/cities", response_model=List[CityResponse])
async def list_cities(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CityMaster).order_by(CityMaster.name))
    return result.scalars().all()

# Route Management
@router.post("/routes", response_model=RouteResponse)
async def create_route(route: RouteCreate, db: AsyncSession = Depends(get_db), admin: User = Depends(get_current_admin)):
    new_route = RouteMaster(**route.model_dump())
    db.add(new_route)
    await db.commit()
    
    # Reload with relations
    result = await db.execute(
        select(RouteMaster)
        .options(joinedload(RouteMaster.origin), joinedload(RouteMaster.destination))
        .filter(RouteMaster.id == new_route.id)
    )
    return result.scalars().first()

@router.get("/routes", response_model=List[RouteResponse])
async def list_routes(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(RouteMaster)
        .options(
            joinedload(RouteMaster.origin), 
            joinedload(RouteMaster.destination),
            selectinload(RouteMaster.stops).joinedload(RouteStop.city)
        )
    )
    return result.scalars().unique().all()

# Route Stop Assignment
@router.post("/stops", response_model=RouteStopResponse)
async def append_stop(route_id: int, city_id: int, stop_order: int, db: AsyncSession = Depends(get_db), admin: User = Depends(get_current_admin)):
    # Verify both exist
    r_stmt = await db.execute(select(RouteMaster).filter(RouteMaster.id == route_id))
    c_stmt = await db.execute(select(CityMaster).filter(CityMaster.id == city_id))
    if not r_stmt.scalars().first() or not c_stmt.scalars().first():
        raise HTTPException(status_code=404, detail="Entity lookup failure: Target Route or Station Offline.")
    
    new_stop = RouteStop(route_id=route_id, city_id=city_id, stop_order=stop_order)
    db.add(new_stop)
    await db.commit()
    
    # Reload with city relation
    result = await db.execute(
        select(RouteStop).options(joinedload(RouteStop.city)).filter(RouteStop.id == new_stop.id)
    )
    return result.scalars().first()

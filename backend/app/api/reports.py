from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload
from datetime import datetime, date
from typing import List

from ..database import get_db
from ..models.user import User, UserRole
from ..models.booking import Booking, BookingStatus, Traveller
from ..models.master import TripSchedule, BusMaster, RouteMaster
from .dependencies import get_current_user

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get("/agent/todays-travellers")
async def get_todays_travellers(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.AGENT:
        raise HTTPException(status_code=403, detail="Only agents can access this report")

    # Get all trips for the agent's buses falling on today's date
    today = date.today()
    
    # 1. Fetch agent's buses
    bus_stmt = select(BusMaster.id).filter(BusMaster.operator_id == current_user.id)
    bus_result = await db.execute(bus_stmt)
    bus_ids = bus_result.scalars().all()

    if not bus_ids:
        return []

    # 2. Fetch trips for today for these buses
    trip_stmt = (
        select(TripSchedule)
        .options(
            joinedload(TripSchedule.route).joinedload(RouteMaster.origin),
            joinedload(TripSchedule.route).joinedload(RouteMaster.destination),
            joinedload(TripSchedule.bus)
        )
        .filter(
            TripSchedule.bus_id.in_(bus_ids),
            # Ideally filter by date: TripSchedule.departure_time >= start_of_day, etc.
            # But SQLite datetime matching can be tricky. We'll fetch upcoming or all and filter in python for now, or use simple filter
            TripSchedule.departure_time >= datetime.combine(today, datetime.min.time()),
            TripSchedule.departure_time <= datetime.combine(today, datetime.max.time())
        )
    )
    trip_result = await db.execute(trip_stmt)
    trips = trip_result.scalars().all()
    trip_ids = [t.id for t in trips]

    if not trip_ids:
        return []

    # 3. Fetch Bookings and Travellers for these trips
    booking_stmt = (
        select(Booking)
        .options(
            joinedload(Booking.travellers),
            joinedload(Booking.user)
        )
        .filter(
            Booking.trip_id.in_(trip_ids),
            Booking.status == BookingStatus.CONFIRMED
        )
    )
    booking_result = await db.execute(booking_stmt)
    bookings = booking_result.scalars().unique().all()

    # Format the report
    report = []
    
    for trip in trips:
        trip_bookings = [b for b in bookings if b.trip_id == trip.id]
        
        travellers_list = []
        for b in trip_bookings:
            for t in b.travellers:
                travellers_list.append({
                    "id": t.id,
                    "name": t.name,
                    "age": t.age,
                    "gender": t.gender,
                    "seat_number": t.seat_number,
                    "booked_by": b.user.full_name,
                    "phone": b.user.phone
                })
                
        # Sort travellers by seat number loosely
        travellers_list.sort(key=lambda x: x["seat_number"])

        report.append({
            "trip_id": trip.id,
            "bus_number": trip.bus.bus_number,
            "route": f"{trip.route.origin.name} - {trip.route.destination.name}",
            "departure": trip.departure_time,
            "travellers": travellers_list,
            "total_count": len(travellers_list)
        })

    return report

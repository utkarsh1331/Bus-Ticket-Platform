import asyncio
import os
import sys

# Correct path for local imports
PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
sys.path.append(PROJECT_ROOT)

from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from app.config import settings
from app.models.user import User
from app.models.master import CityMaster, BusMaster, RouteMaster, TripSchedule, RouteStop
from app.models.booking import Booking
from app.models.finance import CommissionLedger
from app.services.security import get_password_hash
from app.database import Base
from datetime import datetime, timedelta

# Local Session setup to avoid circular issues
engine = create_async_engine(settings.DATABASE_URL, echo=False)
AsyncSessionLocal = async_sessionmaker(bind=engine, expire_on_commit=False)

async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        # Admin
        db.add(User(full_name="Platform Admin", email="admin@buspro.com", phone="9999999999", 
                   hashed_password=get_password_hash("admin123"), role="admin", is_active=True))
        
        # 5 Agents
        for i in range(1, 6):
            db.add(User(full_name=f"Operator {i}", email=f"agent{i}@buspro.com", phone=f"900000000{i}",
                       hashed_password=get_password_hash(f"agent{i}123"), role="agent", is_active=True, commission_rate=10.0 + i))
        
        # 5 Cities
        cities = ["Mumbai", "Pune", "Bangalore", "Hyderabad", "Chennai"]
        for c in cities:
            db.add(CityMaster(name=c, state="IN"))
            
        await db.commit()
        
        # Pull IDs
        from sqlalchemy.future import select
        res = await db.execute(select(User).filter(User.role == "agent"))
        agents = res.scalars().all()
        res = await db.execute(select(CityMaster))
        city_objs = res.scalars().all()

        # 5 Buses & 5 Routes
        trips_data = []
        for i in range(5):
            bus = BusMaster(operator_id=agents[i].id, bus_number=f"MH-BP-{1000+i}", bus_type="Volvo AC Sleeper", total_seats=36)
            db.add(bus)
            route = RouteMaster(origin_id=city_objs[i].id, destination_id=city_objs[(i+1)%5].id, distance_km=300.0)
            db.add(route)
            await db.flush()
            
            trip = TripSchedule(bus_id=bus.id, route_id=route.id, price=600.0 + i*50,
                               departure_time=datetime.now() + timedelta(days=1),
                               arrival_time=datetime.now() + timedelta(days=1, hours=8))
            db.add(trip)
            trips_data.append(trip)

        # Traveler & 5 Bookings
        traveler = User(full_name="Demo User", email="user@buspro.com", phone="8888888888",
                       hashed_password=get_password_hash("user123"), role="user", is_active=True)
        db.add(traveler)
        await db.commit()
        await db.refresh(traveler)

        for i in range(5):
            booking = Booking(user_id=traveler.id, trip_id=trips_data[i].id, seat_numbers=f"U{i+1}", 
                             total_price=trips_data[i].price, payment_status="paid", status="confirmed", payment_id=f"TXN_{i}")
            db.add(booking)
            await db.flush()
            db.add(CommissionLedger(agent_id=agents[i].id, booking_id=booking.id, total_booking_amount=booking.total_price,
                                   commission_percentage=agents[i].commission_rate, 
                                   commission_earned=(booking.total_price * agents[i].commission_rate / 100)))

        await db.commit()
    print("RE-SEED COMPLETE: 5 ENTRIES PER CATEGORY READY.")
    await engine.dispose()

if __name__ == "__main__":
    asyncio.run(seed())

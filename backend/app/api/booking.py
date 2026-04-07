from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import update, func
from sqlalchemy.orm import joinedload, selectinload
from typing import List
from ..database import get_db
from ..models.user import User
from ..models.booking import Booking, BookingStatus, Traveller
from ..models.master import TripSchedule, RouteMaster, BusMaster, RouteStop
from ..schemas.booking import BookingCreate, BookingResponse
from .dependencies import get_current_user

router = APIRouter(prefix="/bookings", tags=["Bookings"])

from ..models.finance import CommissionLedger, PayoutStatus, WalletTransaction, TransactionType

@router.post("/", response_model=BookingResponse)
async def create_booking(booking_data: BookingCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    # 1. Check if trip exists with detailed route and bus info
    trip_stmt = (
        select(TripSchedule)
        .options(
            joinedload(TripSchedule.bus).joinedload(BusMaster.operator),
            joinedload(TripSchedule.route).selectinload(RouteMaster.stops)
        )
        .filter(TripSchedule.id == booking_data.trip_id)
    )
    trip_result = await db.execute(trip_stmt)
    trip = trip_result.scalars().first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    # 2. Financial & Logistical Validation
    # Recalculate price if pro-rata is enabled for this trip
    if trip.pro_rata_fare and booking_data.pickup_stop_id and booking_data.dropoff_stop_id:
        route = trip.route
        cities_in_order = [route.origin_id] + [s.city_id for s in sorted(route.stops, key=lambda x: x.stop_order)] + [route.destination_id]
        try:
            o_idx = cities_in_order.index(booking_data.pickup_stop_id)
            d_idx = cities_in_order.index(booking_data.dropoff_stop_id)
            
            if o_idx < d_idx:
                total_segments = len(cities_in_order) - 1
                price_per_segment = trip.price / total_segments
                trip.price = (d_idx - o_idx) * price_per_segment
        except ValueError:
            pass # Fallback to full price if IDs missing

    # Validate total price against recalculated per-seat price
    expected_total = len(booking_data.seat_numbers.split(',')) * trip.price
    if abs(booking_data.total_price - expected_total) > 1.0: # Allow 1.0 margin for rounding
        raise HTTPException(status_code=400, detail=f"Price mismatch. Expected: {expected_total}, Received: {booking_data.total_price}")

    if booking_data.total_price <= 0:
        raise HTTPException(status_code=400, detail="Financial Anomaly Detected: Net contract value must be positive.")
    
    requested_seats = [s.strip() for s in booking_data.seat_numbers.split(",") if s.strip()]
    if not requested_seats:
        raise HTTPException(status_code=400, detail="Logistics Error: Empty seat payload. Minimum one reservation required.")

    # 3. Check if seats are already taken
    existing_bookings_stmt = select(Booking.seat_numbers).filter(
        Booking.trip_id == booking_data.trip_id,
        Booking.status == BookingStatus.CONFIRMED
    )
    existing_result = await db.execute(existing_bookings_stmt)
    booked_str_list = existing_result.scalars().all()
    
    taken_seats = []
    for s_str in booked_str_list:
        taken_seats.extend([s.strip() for s in s_str.split(",") if s.strip()])
    
    for s in requested_seats:
        if s in taken_seats:
            raise HTTPException(status_code=400, detail=f"Collision: Seat {s} is already reserved in the global network.")

    # 3. Handle Wallet Payment
    if booking_data.payment_id == "wallet":
        # Check sufficient balance
        if current_user.wallet_balance < booking_data.total_price:
            raise HTTPException(status_code=400, detail="Insufficient credits in logistics wallet.")

        # Atomic deduction from User
        current_user.wallet_balance -= booking_data.total_price
        
        # Identify Admin and provide full credit initial
        admin_stmt = select(User).filter(User.role == "admin").order_by(User.id).limit(1)
        admin_res = await db.execute(admin_stmt)
        admin = admin_res.scalars().first()
        
        # Identify Operating Agent
        agent = trip.bus.operator
        
        if admin:
            admin.wallet_balance += booking_data.total_price
            
            # Calculate Commission Slice
            if agent:
                comm_percentage = getattr(agent, 'commission_rate', 10.0) or 10.0
                admin_fee = (booking_data.total_price * comm_percentage) / 100
                agent_net = booking_data.total_price - admin_fee
                
                # Admin disperses net funds to Agent
                admin.wallet_balance -= agent_net
                agent.wallet_balance += agent_net
                
        # Log wallet transactions
        db.add(WalletTransaction(
            user_id=current_user.id,
            amount=-booking_data.total_price,
            transaction_type=TransactionType.BOOKING_PAYMENT,
            description=f"Logistics Fee for Trip {booking_data.trip_id}"
        ))
        
        if admin:
             db.add(WalletTransaction(
                user_id=admin.id,
                amount=booking_data.total_price,
                transaction_type=TransactionType.TOPUP,
                description=f"Incoming Booking Payment: Trip {booking_data.trip_id}"
            ))
        
        if agent:
             db.add(WalletTransaction(
                user_id=agent.id,
                amount=(booking_data.total_price - (booking_data.total_price * (getattr(agent, 'commission_rate', 10.0) or 10.0)/100)),
                transaction_type=TransactionType.TOPUP,
                description=f"Net Settlement for Trip {booking_data.trip_id} (Commission Deducted)"
            ))

    # 4. Create Booking with dummy payment verification
    new_booking = Booking(
        user_id=current_user.id,
        trip_id=booking_data.trip_id,
        seat_numbers=booking_data.seat_numbers,
        total_price=booking_data.total_price,
        status=BookingStatus.CONFIRMED,
        payment_status="paid",
        payment_id=booking_data.payment_id or "DUMMY_AUTO_VERIFIED",
        pickup_city_id=booking_data.pickup_stop_id,
        dropoff_city_id=booking_data.dropoff_stop_id
    )
    
    db.add(new_booking)
    await db.flush() # To get the booking ID for ledger
    
    # 5. Add Travellers
    for t_data in booking_data.travellers:
        new_traveller = Traveller(
            booking_id=new_booking.id,
            name=t_data.name,
            age=t_data.age,
            gender=t_data.gender,
            seat_number=t_data.seat_number
        )
        db.add(new_traveller)
    
    # 6. Create Commission Ledger Entry for Agent
    agent = trip.bus.operator
    if agent:
        commission_earned = (booking_data.total_price * getattr(agent, 'commission_rate', 0) or 0) / 100
        
        ledger_entry = CommissionLedger(
            agent_id=agent.id,
            booking_id=new_booking.id,
            total_booking_amount=booking_data.total_price,
            commission_earned=commission_earned,
            commission_percentage=getattr(agent, 'commission_rate', 0) or 0,
            is_settled=PayoutStatus.PENDING
        )
        db.add(ledger_entry)
    
    await db.commit()
    
    # Reload with full details for response
    result = await db.execute(
        select(Booking)
        .options(
            joinedload(Booking.pickup_city),
            joinedload(Booking.dropoff_city),
            joinedload(Booking.trip).options(
                joinedload(TripSchedule.bus),
                joinedload(TripSchedule.route).options(
                    joinedload(RouteMaster.origin),
                    joinedload(RouteMaster.destination),
                    selectinload(RouteMaster.stops).joinedload(RouteStop.city)
                )
            ),
            selectinload(Booking.travellers),
            joinedload(Booking.user)
        )
        .filter(Booking.id == new_booking.id)
    )
    return result.scalars().first()

@router.get("/my-bookings", response_model=List[BookingResponse])
async def list_my_bookings(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    stmt = (
        select(Booking)
        .options(
            joinedload(Booking.trip).options(
                joinedload(TripSchedule.bus),
                joinedload(TripSchedule.route).options(
                    joinedload(RouteMaster.origin),
                    joinedload(RouteMaster.destination),
                    selectinload(RouteMaster.stops).joinedload(RouteStop.city)
                )
            ),
            selectinload(Booking.travellers),
            joinedload(Booking.pickup_city),
            joinedload(Booking.dropoff_city),
            joinedload(Booking.user)
        )
        .filter(Booking.user_id == current_user.id)
        .order_by(Booking.created_at.desc())
    )
    result = await db.execute(stmt)
    return result.scalars().all()

@router.get("/availability/{trip_id}")
async def get_availability(trip_id: int, db: AsyncSession = Depends(get_db)):
    stmt = select(Booking.seat_numbers).filter(
        Booking.trip_id == trip_id,
        Booking.status == BookingStatus.CONFIRMED
    )
    result = await db.execute(stmt)
    booked_seats = result.scalars().all()
    
    # Flatten the list of comma-separated strings
    all_taken = []
    for s_str in booked_seats:
        all_taken.extend(s_str.split(","))
    
    return {"trip_id": trip_id, "booked_seats": all_taken}

@router.patch("/{booking_id}/cancel", response_model=BookingResponse)
async def cancel_booking(booking_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    stmt = select(Booking).filter(Booking.id == booking_id, Booking.user_id == current_user.id)
    result = await db.execute(stmt)
    booking = result.scalars().first()
    
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if booking.status != BookingStatus.CONFIRMED:
        raise HTTPException(status_code=400, detail="Only confirmed bookings can be cancelled")
        
    booking.status = BookingStatus.CANCELLED
    await db.commit()
    await db.refresh(booking)
    return booking

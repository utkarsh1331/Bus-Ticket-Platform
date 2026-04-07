from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Enum
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from ..database import Base

class Traveller(Base):
    __tablename__ = "travellers"

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id"), nullable=False)
    name = Column(String(100), nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String(20), nullable=False)
    seat_number = Column(String(20), nullable=False)
    
    booking = relationship("Booking", back_populates="travellers")

class BookingStatus(str, enum.Enum):
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"
    REFUNDED = "refunded"

class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    trip_id = Column(Integer, ForeignKey("trip_schedules.id"), nullable=False)
    
    # Stores seat numbers as comma-separated string (e.g. "12,13,14")
    seat_numbers = Column(String(255), nullable=False)
    total_price = Column(Float, nullable=False)
    
    status = Column(Enum(BookingStatus), default=BookingStatus.CONFIRMED)
    
    # Stoppage Details
    pickup_city_id = Column(Integer, ForeignKey("cities.id"), nullable=True)
    dropoff_city_id = Column(Integer, ForeignKey("cities.id"), nullable=True)
    
    # Financial Details
    payment_status = Column(String(20), default="pending") # pending, paid
    payment_id = Column(String(100), nullable=True) # Dummy gateway ID
    
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="bookings")
    trip = relationship("TripSchedule", back_populates="bookings")
    pickup_city = relationship("CityMaster", foreign_keys=[pickup_city_id])
    dropoff_city = relationship("CityMaster", foreign_keys=[dropoff_city_id])
    travellers = relationship("Traveller", back_populates="booking", cascade="all, delete-orphan")

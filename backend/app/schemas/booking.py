from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import List, Optional
from .auth import UserResponse
from .master import TripResponse, CityResponse

class TravellerCreate(BaseModel):
    name: str
    age: int
    gender: str
    seat_number: str

class TravellerResponse(TravellerCreate):
    id: int
    booking_id: int

    model_config = ConfigDict(from_attributes=True)

class BookingBase(BaseModel):
    trip_id: int
    seat_numbers: str # "1,2,3"
    total_price: float
    pickup_stop_id: Optional[int] = None
    dropoff_stop_id: Optional[int] = None

class BookingCreate(BookingBase):
    payment_id: Optional[str] = "dummy_verified_pay"
    travellers: List[TravellerCreate]

class BookingResponse(BaseModel):
    id: int
    user_id: int
    trip_id: int
    seat_numbers: str
    total_price: float
    status: str
    payment_status: str
    pickup_city_id: Optional[int] = None
    dropoff_city_id: Optional[int] = None
    created_at: datetime
    
    trip: Optional[TripResponse] = None
    user: Optional[UserResponse] = None
    pickup_city: Optional[CityResponse] = None
    dropoff_city: Optional[CityResponse] = None
    travellers: List[TravellerResponse] = []

    model_config = ConfigDict(from_attributes=True)

from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import List, Optional

class CityResponse(BaseModel):
    id: int
    name: str
    state: str
    model_config = ConfigDict(from_attributes=True)

class BusResponse(BaseModel):
    id: int
    bus_number: str
    bus_type: str
    total_seats: int
    amenities: Optional[str] = None
    operator_id: int
    model_config = ConfigDict(from_attributes=True)

class RouteStopResponse(BaseModel):
    id: int
    route_id: int
    city_id: int
    city: CityResponse
    stop_order: int
    distance_from_origin: float = 0.0
    time_offset_minutes: int = 0
    model_config = ConfigDict(from_attributes=True)

class RouteChartStop(BaseModel):
    stop_order: int
    city_name: str
    state: str
    distance_from_origin_km: float
    time_offset_minutes: int
    segment_type: str  # 'ORIGIN', 'INTERMEDIATE', 'DESTINATION'

class RouteChartResponse(BaseModel):
    route_id: int
    origin: str
    destination: str
    total_distance_km: float
    estimated_duration_hours: float
    stops: List[RouteChartStop]
    sub_segments: List[dict] = []  # searchable mini-trip segments

class ItineraryGenerateRequest(BaseModel):
    origin_id: int
    destination_id: int
    intermediate_city_ids: List[int]  # ordered list of stops
    distance_km: float
    avg_speed_kmh: float = 60.0
    buffer_per_stop_minutes: int = 10
    departure_hour: int = 6
    departure_minute: int = 0

class RouteResponse(BaseModel):
    id: int
    origin_id: int
    destination_id: int
    origin: CityResponse
    destination: CityResponse
    distance_km: float
    stops: List[RouteStopResponse] = []
    model_config = ConfigDict(from_attributes=True)

class TripResponse(BaseModel):
    id: int
    bus_id: int
    route_id: int
    bus: BusResponse
    route: RouteResponse
    departure_time: datetime
    arrival_time: datetime
    price: float
    pro_rata_fare: bool = False
    available_seats: int = 36
    searched_origin: Optional['CityResponse'] = None
    searched_destination: Optional['CityResponse'] = None
    model_config = ConfigDict(from_attributes=True)

class CityCreate(BaseModel):
    name: str
    state: str

class RouteCreate(BaseModel):
    origin_id: int
    destination_id: int
    distance_km: float

class BusCreate(BaseModel):
    bus_number: str
    bus_type: str
    total_seats: int = 36
    amenities: Optional[str] = ""

class TripCreate(BaseModel):
    bus_id: int
    route_id: int
    departure_time: datetime
    arrival_time: datetime
    price: float
    pro_rata_fare: bool = False

class StorageResponse(BaseModel):
    id: int
    agent_id: int
    item_name: str
    charges: float
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class StorageCreate(BaseModel):
    item_name: str
    charges: float = 0.0

class BulkChargeDivide(BaseModel):
    total_amount: float
    item_ids: List[int]

class BusUpdate(BaseModel):
    bus_number: Optional[str] = None
    bus_type: Optional[str] = None
    total_seats: Optional[int] = None
    amenities: Optional[str] = None

class TripUpdate(BaseModel):
    bus_id: Optional[int] = None
    route_id: Optional[int] = None
    departure_time: Optional[datetime] = None
    arrival_time: Optional[datetime] = None
    price: Optional[float] = None
    pro_rata_fare: Optional[bool] = None

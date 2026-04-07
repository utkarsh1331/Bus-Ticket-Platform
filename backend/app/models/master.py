from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime, Time, JSON, Boolean
from sqlalchemy.orm import relationship
from ..database import Base

class CityMaster(Base):
    __tablename__ = "cities"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True)
    state = Column(String(100), nullable=False)

    # Relationships
    # Routes where this city is origin
    routes_from = relationship("RouteMaster", foreign_keys="RouteMaster.origin_id", back_populates="origin", lazy="selectin")
    # Routes where this city is destination
    routes_to = relationship("RouteMaster", foreign_keys="RouteMaster.destination_id", back_populates="destination", lazy="selectin")

class BusMaster(Base):
    __tablename__ = "buses"
    
    id = Column(Integer, primary_key=True, index=True)
    operator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    bus_number = Column(String(50), nullable=False, unique=True, index=True)
    bus_type = Column(String(50), nullable=False)  # AC/Non-AC, Seater/Sleeper
    total_seats = Column(Integer, nullable=False)
    amenities = Column(String(255)) # Stringified JSON or comma-separated

    # Relationships
    operator = relationship("User", lazy="selectin")
    trips = relationship("TripSchedule", back_populates="bus", lazy="selectin")

class RouteMaster(Base):
    __tablename__ = "routes"
    
    id = Column(Integer, primary_key=True, index=True)
    origin_id = Column(Integer, ForeignKey("cities.id"), nullable=False)
    destination_id = Column(Integer, ForeignKey("cities.id"), nullable=False)
    distance_km = Column(Float, nullable=False)

    # Relationships
    origin = relationship("CityMaster", foreign_keys=[origin_id], back_populates="routes_from", lazy="selectin")
    destination = relationship("CityMaster", foreign_keys=[destination_id], back_populates="routes_to", lazy="selectin")
    trips = relationship("TripSchedule", back_populates="route", lazy="selectin")
    stops = relationship("RouteStop", back_populates="route", cascade="all, delete-orphan", order_by="RouteStop.stop_order", lazy="selectin")

class RouteStop(Base):
    __tablename__ = "route_stops"
    
    id = Column(Integer, primary_key=True, index=True)
    route_id = Column(Integer, ForeignKey("routes.id"), nullable=False)
    city_id = Column(Integer, ForeignKey("cities.id"), nullable=False)
    stop_order = Column(Integer, nullable=False) # 1, 2, 3...
    
    # Distance from origin
    distance_from_origin = Column(Float, default=0.0)
    # Estimated time offset from departure in minutes
    time_offset_minutes = Column(Integer, default=0)

    # Relationships
    route = relationship("RouteMaster", back_populates="stops")
    city = relationship("CityMaster", lazy="selectin")

class TripSchedule(Base):
    __tablename__ = "trip_schedules"
    
    id = Column(Integer, primary_key=True, index=True)
    bus_id = Column(Integer, ForeignKey("buses.id"), nullable=False)
    route_id = Column(Integer, ForeignKey("routes.id"), nullable=False)
    departure_time = Column(DateTime, nullable=False) # Full timestamp for scheduled trips
    arrival_time = Column(DateTime, nullable=False)
    price = Column(Float, nullable=False)
    pro_rata_fare = Column(Boolean, default=False)

    # Relationships
    bus = relationship("BusMaster", back_populates="trips", lazy="selectin")
    route = relationship("RouteMaster", back_populates="trips", lazy="selectin")
    bookings = relationship("Booking", back_populates="trip", lazy="selectin")

class StorageMaster(Base):
    __tablename__ = "storage_items"
    
    id = Column(Integer, primary_key=True, index=True)
    agent_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    item_name = Column(String(255), nullable=False)
    charges = Column(Float, default=0.0)
    created_at = Column(DateTime, default=lambda: datetime.now())
    
    # Relationships
    agent = relationship("User")

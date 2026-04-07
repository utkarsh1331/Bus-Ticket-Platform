from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload, selectinload
from typing import List
from datetime import datetime, timedelta
import math

from ..database import get_db
from ..models.user import User, UserRole
from ..models.master import CityMaster, RouteMaster, RouteStop
from ..schemas.master import RouteChartResponse, RouteChartStop, ItineraryGenerateRequest, RouteResponse
from .dependencies import get_current_admin

router = APIRouter(prefix="/routes", tags=["Route Intelligence"])

# ---------------------------------------------------------------------------
# Curated Indian highway corridor database for AI Smart-Suggest
# ---------------------------------------------------------------------------
INDIAN_CORRIDORS = [
    {
        "id": "jaipur_delhi",
        "origin": "Jaipur",
        "destination": "Delhi",
        "highway": "NH48",
        "distance_km": 282,
        "avg_speed_kmh": 65,
        "departure_hour": 6,
        "departure_minute": 0,
        "stops": ["Shahpura", "Kotputli", "Behror", "Shahjahanpur", "Manesar"],
        "description": "Jaipur → Delhi via NH48 (Delhi-Mumbai Expressway corridor)"
    },
    {
        "id": "delhi_agra",
        "origin": "Delhi",
        "destination": "Agra",
        "highway": "Yamuna Expressway",
        "distance_km": 233,
        "avg_speed_kmh": 80,
        "departure_hour": 7,
        "departure_minute": 0,
        "stops": ["Faridabad", "Mathura"],
        "description": "Delhi → Agra via Yamuna Expressway"
    },
    {
        "id": "delhi_chandigarh",
        "origin": "Delhi",
        "destination": "Chandigarh",
        "highway": "NH44",
        "distance_km": 260,
        "avg_speed_kmh": 70,
        "departure_hour": 6,
        "departure_minute": 30,
        "stops": ["Sonipat", "Panipat", "Karnal", "Ambala"],
        "description": "Delhi → Chandigarh via NH44"
    },
    {
        "id": "mumbai_pune",
        "origin": "Mumbai",
        "destination": "Pune",
        "highway": "Mumbai-Pune Expressway",
        "distance_km": 148,
        "avg_speed_kmh": 90,
        "departure_hour": 7,
        "departure_minute": 0,
        "stops": ["Khopoli", "Khalapur", "Lonavala"],
        "description": "Mumbai → Pune via Mumbai-Pune Expressway"
    },
    {
        "id": "bangalore_mysore",
        "origin": "Bangalore",
        "destination": "Mysore",
        "highway": "NH275",
        "distance_km": 143,
        "avg_speed_kmh": 70,
        "departure_hour": 6,
        "departure_minute": 0,
        "stops": ["Ramnagar", "Mandya"],
        "description": "Bangalore → Mysore via NH275"
    },
    {
        "id": "hyderabad_vijayawada",
        "origin": "Hyderabad",
        "destination": "Vijayawada",
        "highway": "NH65",
        "distance_km": 275,
        "avg_speed_kmh": 65,
        "departure_hour": 7,
        "departure_minute": 0,
        "stops": ["Nalgonda", "Miryalaguda", "Nagarjunasagar"],
        "description": "Hyderabad → Vijayawada via NH65"
    },
    {
        "id": "chennai_bangalore",
        "origin": "Chennai",
        "destination": "Bangalore",
        "highway": "NH44",
        "distance_km": 346,
        "avg_speed_kmh": 70,
        "departure_hour": 21,
        "departure_minute": 0,
        "stops": ["Vellore", "Krishnagiri", "Hosur"],
        "description": "Chennai → Bangalore via NH44 (overnight service)"
    },
    {
        "id": "ahmedabad_surat",
        "origin": "Ahmedabad",
        "destination": "Surat",
        "highway": "NH48",
        "distance_km": 265,
        "avg_speed_kmh": 75,
        "departure_hour": 7,
        "departure_minute": 0,
        "stops": ["Anand", "Vadodara", "Bharuch"],
        "description": "Ahmedabad → Surat via NH48"
    },
    {
        "id": "kolkata_bhubaneswar",
        "origin": "Kolkata",
        "destination": "Bhubaneswar",
        "highway": "NH16",
        "distance_km": 440,
        "avg_speed_kmh": 60,
        "departure_hour": 20,
        "departure_minute": 0,
        "stops": ["Kharagpur", "Balasore", "Bhadrak", "Cuttack"],
        "description": "Kolkata → Bhubaneswar via NH16"
    },
    {
        "id": "jaipur_ajmer",
        "origin": "Jaipur",
        "destination": "Ajmer",
        "highway": "NH48",
        "distance_km": 135,
        "avg_speed_kmh": 65,
        "departure_hour": 8,
        "departure_minute": 0,
        "stops": ["Dudu", "Kishangarh"],
        "description": "Jaipur → Ajmer via NH48"
    },
    {
        "id": "jaipur_jodhpur",
        "origin": "Jaipur",
        "destination": "Jodhpur",
        "highway": "NH62",
        "distance_km": 334,
        "avg_speed_kmh": 65,
        "departure_hour": 6,
        "departure_minute": 0,
        "stops": ["Ajmer", "Beawar", "Pali"],
        "description": "Jaipur → Jodhpur via NH62"
    },
    {
        "id": "delhi_jaipur",
        "origin": "Delhi",
        "destination": "Jaipur",
        "highway": "NH48",
        "distance_km": 282,
        "avg_speed_kmh": 65,
        "departure_hour": 7,
        "departure_minute": 0,
        "stops": ["Manesar", "Shahjahanpur", "Behror", "Kotputli", "Shahpura"],
        "description": "Delhi → Jaipur via NH48 (reverse)"
    }
]


def compute_itinerary(
    cities: list,  # ordered list of CityMaster objects: [origin, ...intermediates, destination]
    distances: list,  # cumulative km from origin for each stop
    avg_speed: float,
    buffer_per_stop: int,
    departure_hour: int,
    departure_minute: int
) -> list:
    """
    Compute arrival/departure times for each stop.
    Returns list of dicts with city info + timing.
    """
    base_date = datetime.now().replace(hour=departure_hour, minute=departure_minute, second=0, microsecond=0)
    
    schedule = []
    for i, (city, distance) in enumerate(zip(cities, distances)):
        # Travel time from origin in minutes
        travel_minutes = int((distance / avg_speed) * 60)
        # Add buffer for each intermediate stop
        buffer_total = buffer_per_stop * i if i > 0 else 0
        total_offset = travel_minutes + buffer_total
        
        arrival = base_date + timedelta(minutes=total_offset)
        departure = arrival + timedelta(minutes=buffer_per_stop) if i < len(cities) - 1 else arrival
        
        segment_type = "ORIGIN" if i == 0 else ("DESTINATION" if i == len(cities) - 1 else "INTERMEDIATE")
        
        schedule.append({
            "stop_order": i,
            "city": city,
            "distance_from_origin_km": distance,
            "time_offset_minutes": total_offset,
            "arrival": arrival,
            "departure": departure if i < len(cities) - 1 else arrival,
            "segment_type": segment_type
        })
    
    return schedule


def build_sub_segments(schedule: list) -> list:
    """
    Build all possible mini-trip segments (every pair of stops)
    for partial booking support.
    """
    segments = []
    n = len(schedule)
    for i in range(n):
        for j in range(i + 1, n):
            origin_stop = schedule[i]
            dest_stop = schedule[j]
            distance = dest_stop["distance_from_origin_km"] - origin_stop["distance_from_origin_km"]
            duration = dest_stop["time_offset_minutes"] - origin_stop["time_offset_minutes"]
            segments.append({
                "from_city": origin_stop["city"].name,
                "from_city_id": origin_stop["city"].id,
                "to_city": dest_stop["city"].name,
                "to_city_id": dest_stop["city"].id,
                "distance_km": round(distance, 1),
                "duration_minutes": duration,
                "departure_time": origin_stop["departure"].isoformat(),
                "arrival_time": dest_stop["arrival"].isoformat(),
                "segment_label": f"{origin_stop['city'].name} → {dest_stop['city'].name}"
            })
    return segments


@router.post("/generate-itinerary", response_model=dict)
async def generate_route_itinerary(
    payload: ItineraryGenerateRequest,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    """
    Logistics Route Intelligence Engine:
    Takes origin, destination, intermediate stops + speed parameters
    and generates a full timed itinerary with sub-routes for partial booking.
    """
    # Fetch all city data
    all_city_ids = [payload.origin_id] + payload.intermediate_city_ids + [payload.destination_id]
    result = await db.execute(select(CityMaster).filter(CityMaster.id.in_(all_city_ids)))
    cities_map = {c.id: c for c in result.scalars().all()}
    
    # Validate all cities exist
    for cid in all_city_ids:
        if cid not in cities_map:
            raise HTTPException(status_code=404, detail=f"City ID {cid} not found")
    
    ordered_cities = [cities_map[cid] for cid in all_city_ids]
    n = len(ordered_cities)
    
    # Distribute distance proportionally across stops
    # Evenly space intermediate stops by default
    segment_count = n - 1
    per_segment_km = payload.distance_km / segment_count
    cumulative_distances = [round(i * per_segment_km, 1) for i in range(n)]
    cumulative_distances[-1] = payload.distance_km  # ensure exact total
    
    # Compute schedule
    schedule = compute_itinerary(
        ordered_cities, cumulative_distances,
        payload.avg_speed_kmh, payload.buffer_per_stop_minutes,
        payload.departure_hour, payload.departure_minute
    )
    
    # Create route in DB
    origin_city = ordered_cities[0]
    dest_city = ordered_cities[-1]
    
    new_route = RouteMaster(
        origin_id=origin_city.id,
        destination_id=dest_city.id,
        distance_km=payload.distance_km
    )
    db.add(new_route)
    await db.flush()
    
    # Create route stops in DB
    for i, stop_data in enumerate(schedule):
        city = stop_data["city"]
        if i == 0 or i == n - 1:
            continue  # origin and destination are not "stops"
        route_stop = RouteStop(
            route_id=new_route.id,
            city_id=city.id,
            stop_order=i,
            distance_from_origin=stop_data["distance_from_origin_km"],
            time_offset_minutes=stop_data["time_offset_minutes"]
        )
        db.add(route_stop)
    
    await db.commit()
    
    total_minutes = schedule[-1]["time_offset_minutes"]
    sub_segments = build_sub_segments(schedule)
    
    # Build chart stops
    chart_stops = []
    for s in schedule:
        chart_stops.append({
            "stop_order": s["stop_order"],
            "city_name": s["city"].name,
            "state": s["city"].state,
            "distance_from_origin_km": s["distance_from_origin_km"],
            "time_offset_minutes": s["time_offset_minutes"],
            "arrival_time": s["arrival"].strftime("%H:%M"),
            "departure_time": s["departure"].strftime("%H:%M") if s["segment_type"] != "DESTINATION" else s["arrival"].strftime("%H:%M"),
            "segment_type": s["segment_type"]
        })
    
    return {
        "route_id": new_route.id,
        "origin": origin_city.name,
        "destination": dest_city.name,
        "total_distance_km": payload.distance_km,
        "estimated_duration_hours": round(total_minutes / 60, 1),
        "avg_speed_kmh": payload.avg_speed_kmh,
        "stops": chart_stops,
        "sub_segments": sub_segments,
        "total_stops": n,
        "total_sub_segments": len(sub_segments)
    }


@router.get("/list", response_model=dict)
async def list_all_routes(db: AsyncSession = Depends(get_db)):
    """
    Public: Returns paginated summary of all routes for dashboard display.
    Includes stop count and sub-segment count.
    """
    result = await db.execute(
        select(RouteMaster)
        .options(
            joinedload(RouteMaster.origin),
            joinedload(RouteMaster.destination),
            selectinload(RouteMaster.stops).joinedload(RouteStop.city)
        )
    )
    routes = result.scalars().unique().all()

    summaries = []
    for route in routes:
        stops = sorted(route.stops, key=lambda s: s.stop_order)
        stop_count = len(stops) + 2  # includes origin + destination
        sub_segment_count = (stop_count * (stop_count - 1)) // 2
        summaries.append({
            "route_id": route.id,
            "origin": route.origin.name,
            "origin_state": route.origin.state,
            "destination": route.destination.name,
            "destination_state": route.destination.state,
            "distance_km": route.distance_km,
            "intermediate_stops": [s.city.name for s in stops],
            "total_stops": stop_count,
            "bookable_segments": sub_segment_count,
        })

    return {"total": len(summaries), "routes": summaries}


@router.get("/corridors", response_model=dict)
async def get_highway_corridors():
    """
    Public: Returns the curated Indian highway corridor database for AI Smart-Suggest.
    Frontend uses this to auto-populate form fields when admin selects a known route.
    """
    return {"corridors": INDIAN_CORRIDORS}


@router.get("/chart/{route_id}", response_model=dict)
async def get_route_chart(route_id: int, db: AsyncSession = Depends(get_db)):
    """
    Public: Returns full route chart for a specific route_id.
    Reconstructs HH:MM arrival/departure times from stored time_offset_minutes.
    Visible to both Admin and Users.
    """
    result = await db.execute(
        select(RouteMaster)
        .options(
            joinedload(RouteMaster.origin),
            joinedload(RouteMaster.destination),
            selectinload(RouteMaster.stops).joinedload(RouteStop.city)
        )
        .filter(RouteMaster.id == route_id)
    )
    route = result.scalars().first()
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")

    stops = sorted(route.stops, key=lambda s: s.stop_order)

    # Build an ordered list of (city_name, state, distance_km, time_offset_min)
    all_points = []
    all_points.append((route.origin.name, route.origin.state, 0.0, 0, "ORIGIN"))
    for s in stops:
        all_points.append((s.city.name, s.city.state, s.distance_from_origin, s.time_offset_minutes, "INTERMEDIATE"))
    
    # Estimate destination offset from last intermediate stop
    if stops:
        last_stop_offset = stops[-1].time_offset_minutes
        last_stop_dist = stops[-1].distance_from_origin
        remaining_dist = route.distance_km - last_stop_dist
        # Use avg 60 km/h as conservative fallback for destination estimate
        est_extra_min = int((remaining_dist / 60) * 60)
        dest_offset = last_stop_offset + est_extra_min + 10  # + 1 buffer
    else:
        dest_offset = int((route.distance_km / 60) * 60)
    
    all_points.append((route.destination.name, route.destination.state, route.distance_km, dest_offset, "DESTINATION"))

    # Reconstruct wall-clock times (use a fixed 06:00 base if not otherwise known)
    base_hour = 6
    base_dt = datetime.now().replace(hour=base_hour, minute=0, second=0, microsecond=0)

    BUFFER = 10  # minutes per stop

    chart_stops = []
    for idx, (city_name, state, dist_km, offset_min, seg_type) in enumerate(all_points):
        arrival_dt = base_dt + timedelta(minutes=offset_min)
        if seg_type != "DESTINATION":
            departure_dt = arrival_dt + timedelta(minutes=BUFFER)
        else:
            departure_dt = arrival_dt

        chart_stops.append({
            "stop_order": idx,
            "city_name": city_name,
            "state": state,
            "distance_from_origin_km": dist_km,
            "time_offset_minutes": offset_min,
            "arrival_time": arrival_dt.strftime("%H:%M"),
            "departure_time": departure_dt.strftime("%H:%M") if seg_type != "DESTINATION" else None,
            "segment_type": seg_type
        })

    # Build sub-segments for all pairs
    n = len(chart_stops)
    sub_segments = []
    for i in range(n):
        for j in range(i + 1, n):
            a = chart_stops[i]
            b = chart_stops[j]
            dist_diff = round((b["distance_from_origin_km"] or route.distance_km) - a["distance_from_origin_km"], 1)
            dur_diff = b["time_offset_minutes"] - a["time_offset_minutes"]
            sub_segments.append({
                "from": a["city_name"],
                "from_city": a["city_name"],
                "to": b["city_name"],
                "to_city": b["city_name"],
                "distance_km": dist_diff,
                "duration_minutes": dur_diff,
                "departure_time": a["departure_time"],
                "arrival_time": b["arrival_time"],
                "segment_label": f"{a['city_name']} → {b['city_name']}"
            })

    total_minutes = all_points[-1][3]
    return {
        "route_id": route_id,
        "origin": route.origin.name,
        "destination": route.destination.name,
        "total_distance_km": route.distance_km,
        "estimated_duration_hours": round(total_minutes / 60, 1),
        "total_stops": n,
        "total_sub_segments": len(sub_segments),
        "stops": chart_stops,
        "sub_segments": sub_segments
    }


@router.get("/chart/{route_id}/public", response_model=dict)
async def get_route_chart_public(route_id: int, db: AsyncSession = Depends(get_db)):
    """Alias - same as /chart/{route_id} but explicitly public."""
    return await get_route_chart(route_id, db)

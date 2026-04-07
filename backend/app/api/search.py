from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import joinedload, selectinload
from typing import List
from ..database import get_db
from ..models.master import TripSchedule, RouteMaster, CityMaster, RouteStop
from sqlalchemy import or_, and_, exists
from datetime import datetime
from ..schemas.master import TripResponse

router = APIRouter(prefix="/search", tags=["Search"])

@router.get("/trips", response_model=List[TripResponse])
async def search_trips(
    origin_city_id: int,
    destination_city_id: int,
    travel_date: str, # Format: YYYY-MM-DD
    db: AsyncSession = Depends(get_db)
):
    try:
        search_date = datetime.strptime(travel_date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
        
    start_dt = datetime.combine(search_date, datetime.min.time())
    end_dt = datetime.combine(search_date, datetime.max.time())

    # Get search city objects for response labeling
    origin_city = await db.scalar(select(CityMaster).filter(CityMaster.id == origin_city_id))
    dest_city = await db.scalar(select(CityMaster).filter(CityMaster.id == destination_city_id))

    if not origin_city or not dest_city:
        return []

    # We need to find trips where:
    # 1. Direct: Route(origin_city_id -> destination_city_id)
    # 2. Stop -> Stop: Origin stop < Destination stop
    # 3. Primary Origin -> Destination stop
    # 4. Origin stop -> Primary Destination
    
    # A cleaner way is to use a subquery to find all route_ids that satisfy the city sequence
    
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
        .join(RouteMaster)
        .filter(
            TripSchedule.departure_time >= start_dt,
            TripSchedule.departure_time <= end_dt
        )
    )
    
    # We will refine the filter below
    # Logic: Either (Route matches city sequence) OR (Stops match city sequence)
    
    # Since SQLAlchemy async is a bit tricky with complex EXISTS, let's pull all results for the day 
    # and filter in Python for accuracy on stoppages.
    
    result = await db.execute(stmt)
    all_trips_today = result.scalars().unique().all()
    
    filtered_trips = []
    for trip in all_trips_today:
        if not trip.route:
            print(f"Skipping Trip {trip.id} as it has no active route mapping.")
            continue
        route = trip.route
        cities_in_order = [int(route.origin_id)] + [int(s.city_id) for s in sorted(route.stops, key=lambda x: x.stop_order)] + [int(route.destination_id)]
        
        # DEBUG: TRACE MATCH
        print(f"--- TRACE TRIP {trip.id} ---")
        print(f"Cities in order: {cities_in_order}")
        print(f"Targeting: {origin_city_id} -> {destination_city_id}")
        
        try:
            if origin_city_id in cities_in_order and destination_city_id in cities_in_order:
                origin_idx = cities_in_order.index(origin_city_id)
                dest_idx = cities_in_order.index(destination_city_id)
                
                if origin_idx < dest_idx:
                    # Map base ORM object correctly to Pydantic TripResponse
                    from ..schemas.master import TripResponse
                    trip_dump = TripResponse.model_validate(trip).model_dump()
                    
                    if trip.pro_rata_fare:
                        total_segments = len(cities_in_order) - 1
                        per_seg = trip.price / total_segments
                        trip_dump["price"] = round((dest_idx - origin_idx) * per_seg, 2)
                    
                    # Force inclusion of the searched cities
                    from ..schemas.master import CityResponse
                    trip_dump["searched_origin"] = CityResponse.model_validate(origin_city)
                    trip_dump["searched_destination"] = CityResponse.model_validate(dest_city)
                    
                    filtered_trips.append(trip_dump)
            else:
                print(f"NO MATCH: Source/Target missing from stop list.")
        except Exception as e:
            print(f"ERROR matching trip {trip.id}: {e}")
            continue
            
    print(f"SEARCH COMPLETE: Found {len(filtered_trips)} segment-valid trips.")
    return filtered_trips

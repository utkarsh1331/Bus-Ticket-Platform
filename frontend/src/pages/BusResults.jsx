import React, { useState, useEffect } from 'react';

import { useLocation, useNavigate } from 'react-router-dom';
import { 
  FaBus, FaClock, FaArrowRight, FaMapMarkerAlt, 
  FaStar, FaShieldAlt, FaChevronLeft, FaSearch,
  FaCalendarAlt, FaWifi, FaBatteryFull, FaWater, FaRoute 
} from 'react-icons/fa';
import Navbar from '../components/Navbar';
import RouteChartViewer from '../components/RouteChartViewer';


import api from '../api';

export default function BusResults() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryParams = new URLSearchParams(location.search);
  
  const origin = queryParams.get('origin');
  const destination = queryParams.get('destination');
  const date = queryParams.get('date');

  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedChart, setExpandedChart] = useState(null); // route_id being viewed


  useEffect(() => {
    fetchResults();
  }, [location.search]);

  const fetchResults = async () => {
    setLoading(true);
    try {
      const res = await api.get('/search/trips', {
        params: { origin_city_id: origin, destination_city_id: destination, travel_date: date }
      });
      setTrips(res.data);
    } catch (err) {
      console.error(err);
      const errorMsg = err.response?.data?.detail;
      setError(typeof errorMsg === 'object' ? JSON.stringify(errorMsg) : (errorMsg || "Search relay disconnected."));
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="d-flex flex-column justify-content-center align-items-center vh-100 bg-white">
      <div className="spinner-border text-danger mb-3"></div>
      <p className="text-secondary fw-black tracking-widest x-small">SCANNING LOGISTICS NETWORK...</p>
    </div>
  );

  return (
    <div className="bg-light pb-5" style={{ minHeight: '100vh' }}>
      <Navbar />
      
      {/* Search Result Summary */}
      <div className="bg-white border-bottom shadow-sm py-4 mb-5" style={{marginTop: '80px'}}>
        <div className="container d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
           <div className="d-flex align-items-center gap-3">
              <button className="btn btn-link text-dark p-0" onClick={() => navigate('/')}><FaChevronLeft className="h4 mb-0"/></button>
              <div>
                 <h4 className="fw-black text-dark-pro mb-0">Search Results</h4>
                 <div className="small fw-bold text-muted flex gap-2">
                    <span className="text-danger">{date}</span>
                    <span>| {trips.length} Options Available</span>
                 </div>
              </div>
           </div>
           <div className="d-flex gap-2">
              <span className="badge-pro bg-light border text-muted x-small">CHEAPEST FIRST</span>
              <span className="badge-pro bg-light border text-muted x-small">EARLIEST FIRST</span>
           </div>
        </div>
      </div>

      <div className="container">
        <div className="row">
           {/* Filters Mockup */}
           <div className="col-lg-3 d-none d-lg-block">
              <div className="card-premium p-4 border-0 shadow-sm sticky-top" style={{top: '120px'}}>
                 <h6 className="fw-black text-dark-pro mb-4">Filters</h6>
                 <div className="mb-4">
                    <label className="x-small fw-black text-muted tracking-widest mb-3">VEHICLE CLASS</label>
                    {['AC Sleeper', 'Non-AC Seater', 'Volvo', 'Scania'].map(f => (
                       <div className="form-check mb-2" key={f}>
                          <input className="form-check-input" type="checkbox" />
                          <label className="form-check-label small fw-bold text-muted-pro">{f}</label>
                       </div>
                    ))}
                 </div>
                 <div className="mb-4 pt-4 border-top">
                    <label className="x-small fw-black text-muted tracking-widest mb-3">AMENITIES</label>
                    {['WiFi', 'Charging', 'Water', 'GPS'].map(f => (
                       <div className="form-check mb-2" key={f}>
                          <input className="form-check-input" type="checkbox" />
                          <label className="form-check-label small fw-bold text-muted-pro">{f}</label>
                       </div>
                    ))}
                 </div>
              </div>
           </div>

           {/* Results List */}
           <div className="col-lg-9">
              {trips.length === 0 ? (
                 <div className="card-premium p-10 text-center shadow-none border-0 bg-transparent opacity-50">
                    <FaSearch className="display-1 mb-4" />
                    <h5 className="fw-black">No Departures Found</h5>
                    <p className="small fw-bold">Try adjusting your travel date or stations.</p>
                 </div>
              ) : (
                 <div className="d-flex flex-column gap-4">
                    {trips.map(trip => (
                       <div key={trip.id} className="card-premium p-0 border-0 shadow-sm animate-slide-up bg-white overflow-hidden" style={{borderRadius: '24px'}}>
                          <div className="row g-0">
                             <div className="col-md-9 p-4 px-md-5">
                                <div className="d-flex justify-content-between align-items-start mb-4">
                                   <div>
                                      <h5 className="fw-black text-dark-pro mb-1">{trip.bus.bus_number}</h5>
                                      <div className="d-flex gap-2">
                                         <span className="badge-pro bg-danger-subtle text-danger x-small">{trip.bus.bus_type}</span>
                                         <span className="text-warning x-small fw-black"><FaStar className="me-1"/> 4.2</span>
                                      </div>
                                   </div>
                                   <div className="text-end">
                                      <span className="x-small fw-black tracking-widest text-muted-pro d-block mb-1">OPERATOR</span>
                                      <span className="fw-bold small text-dark">Verified Logistics Corp</span>
                                   </div>
                                </div>

                                <div className="row align-items-center g-0 mb-4 bg-light p-3 rounded-4">
                                   <div className="col-4">
                                      <div className="h4 mb-0 fw-black text-dark-pro">{new Date(trip.departure_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                      <div className="small fw-bold text-muted">{trip.searched_origin?.name || trip.route.origin.name}</div>
                                   </div>
                                   <div className="col-4 text-center">
                                      <div className="small text-muted-pro fw-bold mb-2">08h 30m</div>
                                      <div className="position-relative d-flex align-items-center">
                                         <div className="w-100" style={{height: '1px', borderBottom: '2px dashed #D1D5DB'}}></div>
                                         <FaBus className="position-absolute start-50 translate-middle-x bg-light px-2 h5 mb-0 text-danger" />
                                      </div>
                                   </div>
                                   <div className="col-4 text-end">
                                      <div className="h4 mb-0 fw-black text-dark-pro">{new Date(trip.arrival_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                                      <div className="small fw-bold text-muted">{trip.searched_destination?.name || trip.route.destination.name}</div>
                                   </div>
                                </div>

                                <div className="d-flex gap-4">
                                    <div className="d-flex align-items-center gap-2 x-small fw-bold text-muted-pro"><FaWifi /> <span className="d-none d-md-inline">WiFi Enabled</span></div>
                                    <div className="d-flex align-items-center gap-2 x-small fw-bold text-muted-pro"><FaBatteryFull /> <span className="d-none d-md-inline">Charging Point</span></div>
                                    <div className="d-flex align-items-center gap-2 x-small fw-bold text-muted-pro"><FaWater /> <span className="d-none d-md-inline">Water Bottle</span></div>
                                </div>
                             </div>
                             <div className="col-md-3 bg-light bg-opacity-50 p-4 d-flex flex-column justify-content-center text-center border-start">
                                <span className="x-small fw-black text-muted tracking-widest mb-1 d-block">STARTING FROM</span>
                                <h2 className="fw-black text-dark-pro mb-4">₹{trip.price}</h2>
                                <button 
                                  className="btn btn-red-pro w-100 py-3 shadow-none fw-black"
                                  onClick={() => navigate('/seat-selection', { state: { trip, origin_city_id: origin, destination_city_id: destination } })}
                                >
                                   SELECT SEATS
                                </button>
                                <button 
                                  className="btn btn-link text-muted x-small fw-black tracking-widest uppercase mt-3 text-decoration-none hover-text-danger"
                                  onClick={() => setExpandedChart(trip.route_id)}
                                >
                                   <FaRoute className="me-1"/> VIEW FULL ROUTE
                                </button>
                                <small className="mt-3 text-success fw-bold x-small">9 Seats Remaining</small>
                             </div>
                          </div>
                       </div>
                    ))}
                 </div>
              )}
           </div>
        </div>
      </div>
      {expandedChart && (
        <div className="modal show d-block" style={{background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(15px)', zIndex: 2100}}>
          <div className="modal-dialog modal-xl modal-dialog-centered">
            <div className="modal-content overflow-hidden border-0 bg-white p-5" style={{borderRadius: '40px'}}>
               <RouteChartViewer routeId={expandedChart} onClose={() => setExpandedChart(null)} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

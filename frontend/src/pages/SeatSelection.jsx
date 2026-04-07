import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  FaBus, FaCheckCircle, FaChevronLeft, 
  FaShieldAlt, FaStar, FaArrowRight
} from 'react-icons/fa';
import api from '../api';

export default function SeatSelection() {
  const location = useLocation();
  const navigate = useNavigate();
  const { trip, origin_city_id, destination_city_id } = location.state || {};
  
  const [bookedSeats, setBookedSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!trip) {
      navigate('/');
      return;
    }
    fetchAvailability();
  }, [trip]);

  const fetchAvailability = async () => {
    try {
      const res = await api.get(`/bookings/availability/${trip.id}`);
      setBookedSeats(res.data.booked_seats);
    } catch (err) {
      console.error("Failed to fetch seat availability");
    } finally {
      setLoading(false);
    }
  };

  const toggleSeat = (seatNum) => {
    if (bookedSeats.includes(seatNum.toString())) return;
    
    if (selectedSeats.includes(seatNum)) {
      setSelectedSeats(selectedSeats.filter(s => s !== seatNum));
    } else {
      if (selectedSeats.length >= 6) {
        alert("Boarding limit: Maximum 6 seats per booking.");
        return;
      }
      setSelectedSeats([...selectedSeats, seatNum]);
    }
  };

  const handleProceed = () => {
    if (selectedSeats.length === 0) {
      alert("Please select your preferred seats.");
      return;
    }
    navigate('/checkout', { 
      state: { 
        trip, 
        selectedSeats, 
        totalPrice: selectedSeats.length * trip.price,
        origin_city_id,
        destination_city_id
      } 
    });
  };

  if (loading) return (
    <div className="d-flex flex-column justify-content-center align-items-center vh-100 bg-white">
      <div className="spinner-border text-danger mb-3"></div>
      <p className="text-secondary fw-bold">CALIBRATING SEATING MAP...</p>
    </div>
  );

  const rows = 9;
  const seats = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 1; c <= 5; c++) {
      if (c === 3) {
        seats.push({ type: 'aisle' });
      } else {
        const seatNum = r * 4 + (c > 3 ? c - 1 : c);
        seats.push({ type: 'seat', number: seatNum });
      }
    }
  }

  return (
    <div className="bg-light pb-5" style={{ minHeight: '100vh' }}>
      {/* Mini Header */}
      <nav className="nav-standard py-3 mb-5 shadow-sm">
        <div className="container d-flex align-items-center gap-3">
          <button className="btn btn-link text-dark p-0" onClick={() => navigate(-1)}><FaChevronLeft className="h4 mb-0"/></button>
          <div className="fw-bold h5 mb-0 text-dark-pro">Seat Allocation: {trip.searched_origin?.name || trip.route.origin.name} → {trip.searched_destination?.name || trip.route.destination.name}</div>
        </div>
      </nav>

      <div className="container">
        <div className="row g-5">
          <div className="col-lg-7 animate-slide-up">
            <div className="card-premium p-4 p-md-5 border-0 shadow-sm" style={{ backgroundColor: 'white', borderRadius: '30px' }}>
              <div className="d-flex justify-content-between mb-5 px-3 align-items-center">
                 <h4 className="fw-black text-dark mb-0">Vehicle View</h4>
                 <div className="small text-muted fw-bold"><FaBus className="me-2 text-danger"/> Front Dashboard</div>
              </div>

              <div className="bus-stage mx-auto border-0" style={{ maxWidth: '400px', backgroundColor: '#F3F4F6', borderRadius: '40px' }}>
                <div className="d-flex justify-content-end mb-4 px-3 opacity-25">
                   <div className="icon-wrap" style={{ transform: 'rotate(90deg)' }}><FaBus style={{ fontSize: '1.8rem' }}/></div>
                </div>

                <div className="d-flex flex-wrap justify-content-center gap-4">
                   {seats.map((s, idx) => (
                     s.type === 'aisle' ? (
                       <div key={`aisle-${idx}`} className="aisle-gap"></div>
                     ) : (
                       <div 
                         key={`seat-${s.number}`}
                         className={`seat-premium ${bookedSeats.includes(s.number.toString()) ? 'booked' : 'available'} ${selectedSeats.includes(s.number) ? 'selected' : ''}`}
                         onClick={() => toggleSeat(s.number)}
                         style={{ 
                            backgroundColor: selectedSeats.includes(s.number) ? '#D84E55' : 'white',
                            borderColor: selectedSeats.includes(s.number) ? '#D84E55' : '#cbd5e1',
                            color: selectedSeats.includes(s.number) ? 'white' : 'inherit'
                         }}
                       >
                         {s.number}
                       </div>
                     )
                   ))}
                </div>
              </div>

              <div className="d-flex justify-content-center gap-4 mt-5">
                 <div className="d-flex align-items-center gap-2 small fw-bold text-muted"><div className="legend-box" style={{ width: '18px', height: '18px', border: '2px solid #cbd5e1', backgroundColor: 'white', borderRadius: '4px' }}></div> Available</div>
                 <div className="d-flex align-items-center gap-2 small fw-bold text-muted"><div className="legend-box" style={{ width: '18px', height: '18px', backgroundColor: '#cbd5e1', borderRadius: '4px' }}></div> Booked</div>
                 <div className="d-flex align-items-center gap-2 small fw-bold text-muted"><div className="legend-box" style={{ width: '18px', height: '18px', backgroundColor: '#D84E55', borderRadius: '4px' }}></div> Your Choice</div>
              </div>
            </div>
          </div>

          <div className="col-lg-5 animate-slide-up">
            <div className="card-premium p-4 p-md-5 sticky-top border-0 shadow-sm" style={{ top: '100px', backgroundColor: 'white', borderRadius: '30px' }}>
              <h4 className="mb-4 fw-black text-dark">Selection Summary</h4>
              
              <div className="trip-info bg-light p-4 rounded-4 mb-5">
                 <div className="mb-3 d-flex justify-content-between align-items-center">
                    <span className="text-muted-pro small fw-bold uppercase">ROUTE</span>
                    <span className="fw-black text-dark">{trip.searched_origin?.name || trip.route.origin.name} to {trip.searched_destination?.name || trip.route.destination.name}</span>
                 </div>
                 <div className="mb-3 d-flex justify-content-between align-items-center">
                    <span className="text-muted-pro small fw-bold uppercase">TIME</span>
                    <span className="fw-black text-dark">{new Date(trip.departure_time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                 </div>
                 <div className="d-flex justify-content-between align-items-center">
                    <span className="text-muted-pro small fw-bold uppercase">COACH</span>
                    <span className="badge-pro bg-success-subtle text-success px-2 py-1"><FaStar className="me-1 small"/> 4.2 Rating</span>
                 </div>
              </div>

              <div className="mb-5">
                 <label className="text-muted fw-bold x-small tracking-widest d-block mb-3">SELECTED SEATS ({selectedSeats.length})</label>
                 <div className="d-flex flex-wrap gap-2">
                    {selectedSeats.length > 0 ? selectedSeats.sort((a,b)=>a-b).map(s => (
                       <span key={s} className="badge bg-danger text-white px-3 py-2 fw-bold" style={{ borderRadius: '10px' }}>SEAT {s}</span>
                    )) : <span className="text-muted small">Select a seat to view fare.</span>}
                 </div>
              </div>

              <div className="fare-breakdown pt-5 border-top">
                  <div className="d-flex justify-content-between mb-3 align-items-center">
                     <span className="text-muted-pro fw-bold">Platform Revenue</span>
                     <h2 className="mb-0 fw-black text-dark">₹{selectedSeats.length * trip.price}</h2>
                  </div>
                  <div className="d-flex justify-content-between mb-5 align-items-center">
                     <span className="text-muted-pro small">GST & Surcharge</span>
                     <span className="text-success small fw-bold">INCLUDED</span>
                  </div>

                  <button className="btn btn-red-pro w-100 py-4 h5 fw-black shadow-sm mb-4" 
                     disabled={selectedSeats.length === 0} 
                     onClick={handleProceed}
                  >
                     CONFIRM RESERVATION <FaArrowRight className="ms-3 small"/>
                  </button>
                  <div className="text-center x-small text-muted fw-bold"><FaShieldAlt className="me-2 text-primary"/> SECURE SSL ENCRYPTED TRANSACTION</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

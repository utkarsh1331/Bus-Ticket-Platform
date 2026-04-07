import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { 
  FaCreditCard, FaLock, FaCheckCircle, 
  FaArrowRight, FaShieldAlt, FaInfoCircle, 
  FaChevronLeft, FaBus
} from 'react-icons/fa';
import api from '../api';

export default function Checkout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { trip, selectedSeats, totalPrice, origin_city_id, destination_city_id } = location.state || {};
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  const [paymentData, setPaymentData] = useState({
    method: 'card', // 'card' or 'wallet'
    cardName: '',
    cardNumber: '',
    expiry: '',
    cvv: ''
  });

  const [travellers, setTravellers] = useState(
    (selectedSeats || []).map(seat => ({
      seat_number: seat,
      name: '',
      age: '',
      gender: 'Male'
    }))
  );

  if (!trip || !selectedSeats) {
    navigate('/');
    return null;
  }

  const handlePayment = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    setTimeout(async () => {
      try {
        await api.post('/bookings/', {
          trip_id: trip.id,
          seat_numbers: selectedSeats.join(','),
          total_price: totalPrice,
          pickup_stop_id: parseInt(origin_city_id),
          dropoff_stop_id: parseInt(destination_city_id),
          payment_id: paymentData.method === 'wallet' ? 'wallet' : 'dummy_card',
          travellers: travellers.map(t => ({ ...t, age: parseInt(t.age) || 18, seat_number: String(t.seat_number) }))
        });
        
        setSuccess(true);
      } catch (err) {
        const errorMsg = err.response?.data?.detail;
        setError(typeof errorMsg === 'object' ? JSON.stringify(errorMsg) : (errorMsg || "Booking failed. Seats might have been taken."));
        setLoading(false);
      }
    }, 2000);
  };

  if (success) {
    return (
      <div className="container py-5 text-center vh-100 d-flex flex-column justify-content-center animate-slide-up">
        <div className="card-premium p-5 mx-auto" style={{maxWidth: '500px', backgroundColor: 'white', borderRadius: '30px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'}}>
          <div className="h1 bg-success-subtle text-success mx-auto mb-4 d-flex align-items-center justify-content-center animate-bounce" style={{width: '90px', height: '90px', borderRadius: '50%', fontSize: '4rem', backgroundColor: '#ECFDF5'}}>
            <FaCheckCircle />
          </div>
          <h1 className="mb-3 fw-black text-dark">Success!</h1>
          <p className="text-muted mb-5 px-4">Your tickets for {trip?.route?.origin?.name || 'this trip'} are confirmed. Identity authorized in network.</p>
          
          <div className="d-flex flex-column gap-3">
             <button className="btn btn-red-pro py-3 fw-black uppercase tracking-widest scale-on-hover" onClick={() => navigate('/dashboard')}>
                View E-Tickets <FaArrowRight className="ms-2 small"/>
             </button>
             <button className="btn btn-white border-0 text-muted small fw-bold" onClick={() => navigate('/')}>
                Back to Ground Control (Home)
             </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-light pb-5" style={{ minHeight: '100vh' }}>
      {/* Navigation Head */}
      <nav className="nav-standard py-3 mb-5 shadow-sm">
        <div className="container d-flex align-items-center gap-3">
          <button className="btn btn-link text-dark p-0" onClick={() => navigate(-1)}><FaChevronLeft className="h4 mb-0"/></button>
          <div className="fw-bold h5 mb-0 text-dark-pro">Secure Checkout</div>
          <div className="ms-auto text-success fw-bold d-flex align-items-center gap-2">
             <FaShieldAlt /> 256-bit Secure
          </div>
        </div>
      </nav>

      <div className="container">
        <div className="row g-5 justify-content-center">
          <div className="col-lg-6 col-md-10">
            <div className="card-premium p-4 p-md-5 animate-slide-up mb-5 bg-white border-0 shadow-sm" style={{borderRadius: '30px'}}>
               <h4 className="mb-5 fw-black text-dark-pro d-flex align-items-center">
                 <FaBus className="me-3 text-danger" /> Traveller Details
               </h4>
               {travellers.map((t, index) => (
                  <div key={t.seat_number} className="mb-4 bg-light p-4 rounded-4 border-0">
                     <h6 className="fw-black text-danger x-small uppercase tracking-widest mb-3">SEAT: {t.seat_number}</h6>
                     <div className="row g-3">
                        <div className="col-12">
                           <input type="text" className="form-control border-0 fw-bold" placeholder="Full Name" required 
                                  value={t.name} onChange={e => {
                                      const arr = [...travellers];
                                      arr[index].name = e.target.value;
                                      setTravellers(arr);
                                  }}/>
                        </div>
                        <div className="col-6">
                           <input type="number" className="form-control border-0 fw-bold" placeholder="Age" required min="1"
                                  value={t.age} onChange={e => {
                                      const arr = [...travellers];
                                      arr[index].age = e.target.value;
                                      setTravellers(arr);
                                  }}/>
                        </div>
                        <div className="col-6">
                           <select className="form-select border-0 fw-bold" value={t.gender} onChange={e => {
                                      const arr = [...travellers];
                                      arr[index].gender = e.target.value;
                                      setTravellers(arr);
                                  }}>
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                              <option value="Other">Other</option>
                           </select>
                        </div>
                     </div>
                  </div>
               ))}
            </div>

            <div className="card-premium p-4 p-md-5 animate-slide-up" style={{backgroundColor: 'white', borderRadius: '30px'}}>
              <h4 className="mb-5 fw-black text-dark d-flex align-items-center">
                <FaCreditCard className="me-3 text-danger" /> Payment Authentication
              </h4>
              
              <div className="alert border-0 bg-primary-subtle text-primary p-4 rounded-4 mb-5 d-flex align-items-center gap-4" style={{backgroundColor: '#EFF6FF'}}>
                <FaInfoCircle className="h3 mb-0" />
                <span className="small fw-bold">Test Environment: Use any dummy card details for this professional simulation.</span>
              </div>

              {error && <div className="alert alert-danger p-3 mb-4 rounded-3 border-0 bg-opacity-10 text-danger">{error}</div>}

              <div className="d-flex mb-5 gap-3">
                  <div className={`p-3 text-center grow cursor-pointer w-100 rounded-4 fw-black transition-all ${paymentData.method === 'card' ? 'bg-dark text-white shadow-sm' : 'bg-light text-muted border border-light'}`}
                       onClick={() => setPaymentData({...paymentData, method: 'card'})}>CREDIT / DEBIT</div>
                  <div className={`p-3 text-center grow cursor-pointer w-100 rounded-4 fw-black transition-all ${paymentData.method === 'wallet' ? 'bg-danger text-white shadow-sm' : 'bg-light text-muted border border-light'}`}
                       onClick={() => setPaymentData({...paymentData, method: 'wallet'})}>B2B WALLET</div>
              </div>

              <form onSubmit={handlePayment}>
                {paymentData.method === 'card' && (
                  <>
                    <div className="mb-4">
                  <label className="text-muted fw-bold x-small tracking-widest d-block mb-2">CARDHOLDER NAME</label>
                  <input type="text" className="form-control input-pro border-0 py-3 shadow-none fw-bold" placeholder="E.G. ALAN TURING" required 
                    value={paymentData.cardName} onChange={e => setPaymentData({...paymentData, cardName: e.target.value.toUpperCase()})} />
                </div>
                <div className="mb-4">
                  <label className="text-muted fw-bold x-small tracking-widest d-block mb-2">CARD NUMBER</label>
                  <input type="text" className="form-control input-pro border-0 py-3 shadow-none fw-bold" placeholder="•••• •••• •••• ••••" maxLength="16" required
                    value={paymentData.cardNumber} onChange={e => setPaymentData({...paymentData, cardNumber: e.target.value})} />
                </div>
                <div className="row g-4 mb-5">
                  <div className="col-6">
                    <label className="text-muted fw-bold x-small tracking-widest d-block mb-2">EXPIRY DATE</label>
                    <input type="text" className="form-control input-pro border-0 py-3 shadow-none fw-bold" placeholder="MM/YY" maxLength="5" required
                      value={paymentData.expiry} onChange={e => setPaymentData({...paymentData, expiry: e.target.value})} />
                  </div>
                  <div className="col-6">
                    <label className="text-muted fw-bold x-small tracking-widest d-block mb-1">CVC CODE</label>
                    <input type="password" className="form-control input-pro border-0 py-3 shadow-none fw-bold" placeholder="***" maxLength="3" required={paymentData.method === 'card'}
                      value={paymentData.cvv} onChange={e => setPaymentData({...paymentData, cvv: e.target.value})} />
                  </div>
                </div>
                </>)}

                {paymentData.method === 'wallet' && (
                   <div className="alert bg-danger-subtle text-danger border-0 p-4 rounded-4 mb-5">
                      <p className="mb-0 fw-bold small">The total amount will be deducted from your digital reserve wallet. Ensure you have sufficient balance.</p>
                   </div>
                )}

                <div className="p-4 rounded-4 mb-5 border-0 bg-light">
                   <div className="d-flex justify-content-between align-items-end">
                      <div>
                         <span className="text-muted x-small fw-bold tracking-widest d-block mb-1">TOTAL PREMIUM REVENUE</span>
                         <h1 className="mb-0 fw-black text-dark">₹{totalPrice}</h1>
                      </div>
                      <div className="text-success h5 mb-0 fw-black px-1">GST INCL.</div>
                   </div>
                </div>

                <button 
                  type="submit" 
                  className="btn btn-red-pro w-100 justify-content-center py-4 h5 fw-black shadow-sm mb-4"
                  disabled={loading}
                >
                  {loading ? <div className="spinner-border spinner-border-sm"></div> : <><FaLock className="me-3 small" /> PAY AND CONFIRM TICKET</>}
                </button>
                <div className="text-center x-small text-muted fw-bold"><FaShieldAlt className="me-2 text-primary"/> PCI-DSS COMPLIANT ENCRYPTION</div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

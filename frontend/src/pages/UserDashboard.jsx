import React, { useState, useEffect } from 'react';
import api from '../api';
import { useNavigate } from 'react-router-dom';
import { 
  FaBus, FaSignOutAlt, FaTicketAlt, FaCalendarAlt, 
  FaCheckCircle, FaUndoAlt, FaPrint, FaArrowRight, FaClock, FaStar, 
  FaUserCircle, FaQrcode, FaDownload, FaCoins, FaMapMarkedAlt, FaHistory, FaRoute
} from 'react-icons/fa';
import Sidebar from '../components/Sidebar';
import RouteChartViewer from '../components/RouteChartViewer';

export default function UserDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('bookings'); 
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [expandedChart, setExpandedChart] = useState(null);
  
  // Profile & Wallet state
  const [userProfile, setUserProfile] = useState(null);
  const [editProfile, setEditProfile] = useState({});
  const [walletHistory, setWalletHistory] = useState([]);
  const [topupAmount, setTopupAmount] = useState('');
  
  const fetchDashData = async () => {
    setLoading(true);
    // Profile Identity Fetch (Crucial for Wallet)
    try {
      const meRes = await api.get('/auth/me');
      setUserProfile(meRes.data);
      setEditProfile(meRes.data);
      localStorage.setItem('user', JSON.stringify(meRes.data));
    } catch (err) {
      console.error("Profile Sync Fault");
    }

    // Reservation Ledger
    try {
      const bookRes = await api.get('/bookings/my-bookings');
      setBookings(bookRes.data || []);
    } catch (err) {
      console.error("Travel Journal Sync Fault");
    }

    // Wallet Ledger
    try {
      const walletRes = await api.get('/finance/wallet/history');
      setWalletHistory(walletRes.data || []);
    } catch (err) {
      console.error("Treasury Sync Fault");
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchDashData();
  }, []);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.patch('/auth/update', {
        full_name: editProfile.full_name,
        phone: editProfile.phone,
        gender: editProfile.gender,
        age: editProfile.age ? parseInt(editProfile.age) : null
      });
      setUserProfile(res.data);
      localStorage.setItem('user', JSON.stringify(res.data));
      alert("Profile Identity Synced Successfully.");
    } catch(err) {
      alert("Sync Failed: " + (err.response?.data?.detail || "Unknown error"));
    }
  };

  const handleTopup = async (e) => {
    e.preventDefault();
    const amount = parseFloat(topupAmount);
    if (isNaN(amount) || amount <= 0) {
      alert("Please enter a valid numeric amount to replenish your reserve.");
      return;
    }
    
    try {
      await api.post('/finance/wallet/topup', { amount: amount, payment_id: "demo_topup_gateway" });
      setTopupAmount('');
      await fetchDashData();
      alert("Digital Reserve Replenished Successfully!");
    } catch(err) {
      alert("Topup Relay Failure: " + (err.response?.data?.detail || "Regional treasury offline."));
    }
  };

  if (loading) return (
    <div className="d-flex flex-column justify-content-center align-items-center vh-100 bg-white">
      <div className="spinner-border text-danger mb-3" style={{ width: '3rem', height: '3rem' }}></div>
      <p className="text-secondary fw-black tracking-widest x-small uppercase">Synchronizing Traveler Hub...</p>
    </div>
  );

  const user = JSON.parse(localStorage.getItem('user'));

  return (
    <div className="dashboard-view-container">
      <Sidebar role="user" activeTab={activeTab} setActiveTab={setActiveTab} onLogout={() => { localStorage.clear(); window.location.href='/login'; }} />

      <main className="main-content-area">
        <header className="mb-5 d-flex justify-content-between align-items-center animate-slide-up">
           <div>
             <h4 className="fw-black text-dark-pro mb-1">Traveler Hub: {userProfile?.full_name?.split(' ')[0]}</h4>
             <p className="text-muted small fw-bold mb-0">Identity verified. Your regional itinerary is active.</p>
           </div>
            <div className="d-flex gap-3">
               <button className="btn btn-light px-3 py-2 border rounded-4 shadow-none small d-flex align-items-center gap-2 hover-scale" onClick={fetchDashData}>
                  <FaUndoAlt className={loading ? 'fa-spin' : ''}/> SYNC HUB
               </button>
               <div className="card-premium px-4 py-2 border shadow-none bg-danger text-white d-flex align-items-center gap-3 cursor-pointer hover-scale" onClick={() => setActiveTab('wallet')}>
                  <FaCoins /> <span className="fw-black h6 mb-0 tracking-widest">₹{userProfile?.wallet_balance || 0}</span>
               </div>
               <button className="btn btn-dark px-4 py-2 fw-black shadow-none small d-flex align-items-center gap-2 hover-scale transition-all" onClick={() => navigate('/')}>BOOK NEW</button>
            </div>
        </header>

        <div className="content-workspace animate-slide-up">
              {activeTab === 'bookings' && (
                <div className="card-premium p-4 p-md-5 border-0 shadow-sm animate-slide-up">
                  <h3 className="fw-black text-dark-pro mb-5 border-bottom pb-4 uppercase x-small">Active Reservations</h3>
                  <div className="table-responsive">
                    <table className="table table-hover align-middle border-0">
                      <thead>
                        <tr className="x-small fw-black text-muted tracking-widest border-0 uppercase">
                          <th className="py-2 border-0">TRAJECTORY</th>
                          <th className="py-2 border-0">COACH</th>
                          <th className="py-2 border-0">SEATS</th>
                          <th className="py-2 border-0 text-end">OPERATIONS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.map(b => (
                           <tr key={b.id}>
                              <td className="py-4 border-0">
                                 <div className="fw-black text-dark h6 mb-0 d-flex align-items-center gap-2">
                                     {(b.pickup_city?.name || b.trip.route.origin.name)} <FaArrowRight className="x-small text-danger opacity-50"/> {(b.dropoff_city?.name || b.trip.route.destination.name)}
                                     {((b.pickup_city_id && b.pickup_city_id !== b.trip.route.origin_id) || (b.dropoff_city_id && b.dropoff_city_id !== b.trip.route.destination_id)) && <span className="badge-pro bg-success-subtle text-success x-small py-1 px-2 border-0">MID-ROUTE SEGMENT</span>}
                                 </div>
                                 <small className="text-muted small fw-bold">{new Date(b.trip.departure_time).toLocaleString()}</small>
                              </td>
                              <td className="border-0"><span className="badge-pro bg-light text-dark">{b.trip.bus.bus_number}</span></td>
                              <td className="border-0"><span className="badge-pro bg-danger text-white border-0 fw-black">{b.seat_numbers}</span></td>
                              <td className="text-end border-0">
                                 <div className="d-flex gap-2 justify-content-end">
                                   <button className="btn btn-outline-danger btn-sm fw-black shadow-none px-4 py-2" onClick={() => setSelectedTicket(b)}><FaTicketAlt className="me-2"/> E-PASS</button>
                                   <button className="btn btn-white btn-sm text-primary border-0 fw-black shadow-none px-4 py-2"><FaMapMarkedAlt className="me-2"/> LIVE</button>
                                    <button
                                      className="btn btn-light btn-sm text-dark border fw-black shadow-none px-3 py-2"
                                      onClick={() => setExpandedChart(expandedChart === b.trip.route.id ? null : b.trip.route.id)}
                                    ><FaRoute className="me-1"/> ROUTE</button>
                                 </div>
                              </td>
                           </tr>
                        ))}
                        {bookings.length === 0 && <tr><td colSpan="4" className="text-center py-5 text-muted fw-bold uppercase x-small tracking-widest">No active travel identities found.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'profile' && (
                <div className="card-premium p-5 border-0 shadow-sm animate-slide-up bg-white">
                  <h3 className="fw-black text-dark-pro mb-4 border-bottom pb-3 uppercase x-small"><FaUserCircle className="me-2"/> Identity Configuration</h3>
                  <form onSubmit={handleProfileUpdate}>
                    <div className="row g-4">
                      <div className="col-md-6">
                        <label className="fw-black text-muted x-small tracking-widest mb-2">FULL DESIGNATION</label>
                        <input type="text" className="form-control form-control-lg bg-light border-0 fw-bold" value={editProfile.full_name || ''} onChange={e => setEditProfile({...editProfile, full_name: e.target.value})} required/>
                      </div>
                      <div className="col-md-6">
                        <label className="fw-black text-muted x-small tracking-widest mb-2">COMM LINK (PHONE)</label>
                        <input type="text" className="form-control form-control-lg bg-light border-0 fw-bold" value={editProfile.phone || ''} onChange={e => setEditProfile({...editProfile, phone: e.target.value})} required/>
                      </div>
                      <div className="col-md-6">
                        <label className="fw-black text-muted x-small tracking-widest mb-2">AGE (CYCLES)</label>
                        <input type="number" className="form-control form-control-lg bg-light border-0 fw-bold" value={editProfile.age || ''} onChange={e => setEditProfile({...editProfile, age: e.target.value})} min="1"/>
                      </div>
                      <div className="col-md-6">
                        <label className="fw-black text-muted x-small tracking-widest mb-2">GENDER CLASSIFICATION</label>
                        <select className="form-select form-select-lg bg-light border-0 fw-bold" value={editProfile.gender || ''} onChange={e => setEditProfile({...editProfile, gender: e.target.value})}>
                          <option value="">Select Category</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div className="col-12 mt-5">
                        <button type="submit" className="btn btn-danger btn-lg fw-black disabled-hover w-100 uppercase tracking-widest shadow-sm">Commit Identity Changes</button>
                      </div>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === 'wallet' && (
                <div className="row g-5 animate-slide-up">
                  <div className="col-md-5">
                     <div className="card-premium p-5 border-0 shadow-sm bg-danger text-white relative overflow-hidden">
                       <FaCoins className="display-1 position-absolute opacity-10" style={{ right: '-20px', bottom: '-20px'}}/>
                       <h6 className="fw-black x-small mb-1 uppercase tracking-widest text-white-50">Available Funds (INR)</h6>
                       <h1 className="fw-black display-4 mb-4">₹{userProfile?.wallet_balance || 0}</h1>
                       
                       <form onSubmit={handleTopup} className="mt-4 pt-4 border-top border-light border-opacity-25">
                         <label className="fw-black x-small text-white-50 uppercase tracking-widest mb-3 d-block">Replenish Reserve</label>
                         <div className="input-group mb-3 custom-input-group">
                           <span className="input-group-text bg-white border-0 fw-black text-danger">₹</span>
                           <input type="number" className="form-control form-control-lg border-0 fw-black" placeholder="Amount" value={topupAmount} onChange={e => setTopupAmount(e.target.value)} required min="1"/>
                         </div>
                         <button type="submit" className="btn btn-dark w-100 py-3 fw-black small uppercase tracking-widest hover-scale shadow-sm">Execute Transfer</button>
                       </form>
                     </div>
                  </div>
                  <div className="col-md-7">
                    <div className="card-premium p-5 border-0 shadow-sm bg-white h-100">
                      <h4 className="fw-black text-dark-pro mb-4 border-bottom pb-3 uppercase x-small d-flex align-items-center gap-2"><FaHistory className="text-danger"/> Ledger History</h4>
                      <div className="table-responsive" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                        <table className="table table-hover align-middle border-0">
                          <tbody>
                            {walletHistory.map(txn => (
                              <tr key={txn.id}>
                                <td className="py-3 border-0">
                                  <div className="d-flex align-items-center gap-3">
                                    <div className={`icon-circle ${txn.amount > 0 ? 'bg-success-light text-success' : 'bg-danger-light text-danger'}`}>
                                      {txn.amount > 0 ? '+' : '-'}
                                    </div>
                                    <div>
                                      <div className="fw-black text-dark mb-0 capitalize">{txn.transaction_type.replace('_', ' ')}</div>
                                      <small className="text-muted small fw-bold">{new Date(txn.created_at).toLocaleString()}</small>
                                    </div>
                                  </div>
                                </td>
                                <td className="border-0 text-end">
                                  <div className={`fw-black ${txn.amount > 0 ? 'text-success' : 'text-dark'}`}>{txn.amount > 0 ? '+' : ''}₹{Math.abs(txn.amount)}</div>
                                </td>
                              </tr>
                            ))}
                            {walletHistory.length === 0 && <tr><td colSpan="2" className="text-center py-5 text-muted fw-bold x-small uppercase tracking-widest">Ledger is empty.</td></tr>}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              )}
        </div>
      </main>

      {selectedTicket && (
        <div className="modal show d-block" style={{background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(15px)', zIndex: 2000}}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content overflow-hidden border-0 bg-white" style={{borderRadius: '40px'}}>
               <div className="row g-0">
                  <div className="col-md-8 p-5">
                     <h4 className="fw-black text-dark-pro mb-5 border-bottom pb-3 uppercase tracking-widest x-small">BOARDING AUTHORIZATION PASS</h4>
                     <div className="row g-4 mb-5">
                        <div className="col-6">
                           <small className="text-muted x-small fw-black tracking-widest d-block mb-1">ORIGIN TERMINAL</small>
                           <h2 className="fw-black text-danger mb-0 uppercase">{selectedTicket.pickup_city?.name || selectedTicket.trip.route.origin.name}</h2>
                        </div>
                        <div className="col-6 text-end">
                           <small className="text-muted x-small fw-black tracking-widest d-block mb-1">DESTINATION RELAY</small>
                           <h2 className="fw-black text-dark-pro mb-0 uppercase">{selectedTicket.dropoff_city?.name || selectedTicket.trip.route.destination.name}</h2>
                        </div>
                     </div>
                     <div className="row g-4 pt-4 border-top">
                        <div className="col-4">
                           <small className="text-muted x-small fw-black tracking-widest d-block mb-1">COACH#</small>
                           <div className="fw-black h6 text-dark">{selectedTicket.trip.bus.bus_number}</div>
                        </div>
                        <div className="col-4">
                           <small className="text-muted x-small fw-black tracking-widest d-block mb-1">ASSIGNED SEATS</small>
                           <div className="fw-black h6 text-danger">{selectedTicket.seat_numbers}</div>
                        </div>
                        <div className="col-4 text-end">
                           <small className="text-muted x-small fw-black tracking-widest d-block mb-1">CONTRACT FARE</small>
                           <div className="fw-black h6 text-dark font-mono">₹{selectedTicket.total_price}</div>
                        </div>
                     </div>
                     <div className="mt-5 pt-4 border-top">
                        <small className="text-muted x-small fw-black tracking-widest d-block mb-3">PASSENGER MANIFEST</small>
                        {selectedTicket.travellers.map((t, idx) => (
                          <div key={idx} className="d-flex justify-content-between align-items-center mb-2">
                             <div className="fw-bold text-dark small">{t.name} ({t.age}, {t.gender})</div>
                             <div className="badge-pro bg-light text-dark x-small py-1 px-2">SEAT {t.seat_number}</div>
                          </div>
                        ))}
                     </div>
                  </div>
                  <div className="col-md-4 p-5 bg-danger text-white d-flex flex-column justify-content-center text-center">
                     <div className="bg-white p-4 rounded-4 mb-5 d-inline-block mx-auto shadow-lg"><FaQrcode className="h1 text-dark mb-0" style={{fontSize: '90px'}}/></div>
                     <h6 className="fw-black mb-1 x-small uppercase tracking-widest">Pass Validation ID</h6>
                     <h3 className="fw-black mb-5">REF-LOG-{selectedTicket.id}</h3>
                     <div className="d-flex gap-2">
                        <button className="btn btn-white w-100 py-3 fw-black shadow-sm small text-danger" onClick={() => setSelectedTicket(null)}>BACK</button>
                        <button className="btn btn-dark w-100 py-3 fw-black shadow-sm small" onClick={() => window.print()}><FaPrint className="me-2"/> PRINT PASS</button>
                     </div>
                  </div>
               </div>
            </div>
          </div>
        </div>
      )}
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

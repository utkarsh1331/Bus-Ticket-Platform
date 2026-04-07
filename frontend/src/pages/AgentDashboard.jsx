import React, { useState, useEffect } from 'react';
import api from '../api';
import { 
  FaBus, FaClock, FaPlus, FaRoute, FaArrowRight, FaExclamationTriangle, 
  FaWallet, FaChartLine, FaHistory, FaLifeRing, FaCalendarCheck, FaTrash, FaCheckDouble,
  FaUserCircle, FaUsers
} from 'react-icons/fa';
import Sidebar from '../components/Sidebar';
import RouteChartViewer from '../components/RouteChartViewer';

export default function AgentDashboard() {
  const [activeTab, setActiveTab] = useState('trips'); 
  const [buses, setBuses] = useState([]);
  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [finSummary, setFinSummary] = useState({ total_earned: 0, total_settled: 0, pending_settlement: 0, commission_rate: 10 });
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedChart, setExpandedChart] = useState(null);
  
  const [todaysTravellers, setTodaysTravellers] = useState([]);
  const [userProfile, setUserProfile] = useState(null);
  const [editProfile, setEditProfile] = useState({});

  const [newBus, setNewBus] = useState({ bus_number: '', bus_type: '', total_seats: 36, amenities: '' });
  const [newTrip, setNewTrip] = useState({ bus_id: '', route_id: '', departure_time: '', arrival_time: '', price: '', pro_rata_fare: false });

  // Storage State
  const [storageItems, setStorageItems] = useState([]);
  const [selectedStorageIds, setSelectedStorageIds] = useState([]);
  const [totalDivideAmount, setTotalDivideAmount] = useState('');
  const [newStorageItem, setNewStorageItem] = useState({ item_name: '', charges: 0 });

  const [editingBus, setEditingBus] = useState(null);
  const [editingTrip, setEditingTrip] = useState(null);
  const [editingRoute, setEditingRoute] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    
    // 1. Identity Verification
    try {
      const meRes = await api.get('/auth/me');
      if (meRes.data) {
        setUserProfile(meRes.data);
        setEditProfile(meRes.data);
      }
    } catch (err) { 
      console.error("Identity Synchronicity Fault"); 
    }

    // 2. Logistics Backbone
    try {
      const [busesRes, tripsRes, routesRes] = await Promise.all([
        api.get('/agent/masters/buses'),
        api.get('/agent/masters/trips'),
        api.get('/agent/masters/routes')
      ]);
      setBuses(busesRes.data || []);
      setTrips(tripsRes.data || []);
      setRoutes(routesRes.data || []);
    } catch (err) { 
        console.error("Logistics backbone fault"); 
        setError("Regional Network Registry Restricted. Some logistics tools may be offline.");
    }

    // 3. Treasury & Revenue
    try {
      const [summaryRes, ledgerRes] = await Promise.all([
        api.get('/finance/agent/summary'),
        api.get('/finance/agent/ledgers')
      ]);
      if (summaryRes.data) setFinSummary(summaryRes.data);
      setLedger(ledgerRes.data || []);
    } catch (err) { 
      console.error("Treasury ledger fault"); 
    }

    // 4. Human Intelligence & Hub Fees
    try {
      const [travellersRes, storageRes] = await Promise.all([
        api.get('/reports/agent/todays-travellers').catch(() => ({data: []})),
        api.get('/storage/').catch(() => ({data: []}))
      ]);
      setTodaysTravellers(travellersRes.data || []);
      setStorageItems(storageRes.data || []);
    } catch (err) { 
      console.error("Telemetry channel fault"); 
    }

    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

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
      alert("Operator Identity Synced Successfully.");
    } catch(err) {
      alert("Sync Failed: " + (err.response?.data?.detail || "Unknown error"));
    }
  };

  const createBus = async (e) => {
    e.preventDefault();
    try {
      await api.post('/agent/masters/buses', newBus);
      setNewBus({ bus_number: '', bus_type: '', total_seats: 36, amenities: '' });
      fetchData();
      alert("Fleet Registry Updated: Coach Identity Registered.");
    } catch (err) { alert(err.response?.data?.detail || "Coach Registration Failed: Serial Collision."); }
  };

  const deleteBus = async (id) => {
    if (!confirm("Confirm Coach Retirement?")) return;
    try {
      await api.delete(`/agent/masters/buses/${id}`);
      fetchData();
    } catch (err) { alert(err.response?.data?.detail || "Retirement Denied: Active Logistics Dependency Found."); }
  };

  const updateBus = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/agent/masters/buses/${editingBus.id}`, editingBus);
      setEditingBus(null);
      fetchData();
    } catch (err) { alert("Update Failed."); }
  };

  const createTrip = async (e) => {
    e.preventDefault();
    try {
      await api.post('/agent/masters/trips', newTrip);
      setNewTrip({ bus_id: '', route_id: '', departure_time: '', arrival_time: '', price: '', pro_rata_fare: false });
      fetchData();
      alert("Logistics Dispatch Confirmed: Trip Live.");
    } catch (err) { 
      if (err.response) {
        let msg = err.response.data.detail;
        if (Array.isArray(msg)) msg = msg.map(m => m.loc.join('.') + ': ' + m.msg).join(', ');
        alert("Server Reject: " + (msg || err.response.statusText));
      } else {
        alert("Network Error: " + err.message);
      }
    }
  };

  const deleteTrip = async (id) => {
    if (!confirm("Confirm Trip Cancellation?")) return;
    try {
      await api.delete(`/agent/masters/trips/${id}`);
      fetchData();
    } catch (err) { alert("Cancellation Denied."); }
  };

  const updateTrip = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        bus_id: editingTrip.bus_id,
        route_id: editingTrip.route_id,
        departure_time: editingTrip.departure_time,
        arrival_time: editingTrip.arrival_time,
        price: parseFloat(editingTrip.price),
        pro_rata_fare: editingTrip.pro_rata_fare
      };
      await api.patch(`/agent/masters/trips/${editingTrip.id}`, payload);
      setEditingTrip(null);
      fetchData();
    } catch (err) { alert("Update Failed."); }
  };

  const deleteRoute = async (id) => {
    if (!confirm("Confirm Route Retirement? Logistics channel will be closed.")) return;
    try {
      await api.delete(`/agent/masters/routes/${id}`);
      fetchData();
    } catch (err) { alert(err.response?.data?.detail || "Deletory Denied: Dependency Link Active."); }
  };

  const createStorageItem = async (e) => {
    e.preventDefault();
    try {
      await api.post('/storage/', newStorageItem);
      setNewStorageItem({ item_name: '', charges: 0 });
      fetchData();
    } catch (err) { alert("Storage Registry Fail."); }
  };

  const deleteStorageItem = async (id) => {
    if (!confirm("Release Storage Asset?")) return;
    try {
      await api.delete(`/storage/${id}`);
      fetchData();
    } catch (err) { alert("Deletion Denied."); }
  };

  const divideStorageCharges = async () => {
    if (selectedStorageIds.length === 0 || !totalDivideAmount) {
      alert("Select items and specify total amount first.");
      return;
    }
    try {
      await api.post('/storage/divide-charges', {
        total_amount: parseFloat(totalDivideAmount),
        item_ids: selectedStorageIds
      });
      setTotalDivideAmount('');
      setSelectedStorageIds([]);
      fetchData();
      alert("Charges Divided Successfully.");
    } catch (err) { alert("Network error during charge division."); }
  };

  if (loading) return (
    <div className="d-flex flex-column justify-content-center align-items-center vh-100 bg-white">
      <div className="spinner-border text-danger mb-3" style={{ width: '3rem', height: '3rem' }}></div>
      <p className="text-secondary fw-black tracking-widest x-small">BOOTING LOGISTICS DASHBOARD...</p>
    </div>
  );

  return (
    <div className="dashboard-view-container">
      <Sidebar role="agent" activeTab={activeTab} setActiveTab={setActiveTab} onLogout={() => { localStorage.clear(); window.location.href='/login'; }} />

      <main className="main-content-area">
        <header className="mb-5 d-flex justify-content-between align-items-center animate-slide-up">
           <div>
             <h4 className="fw-black text-dark-pro mb-1">Fleet Dispatcher Console</h4>
             <p className="text-muted small fw-bold mb-0">Manage vehicles and authorized regional departures.</p>
           </div>
           <div className="card-premium py-3 px-4 border shadow-none bg-success bg-opacity-10 text-success d-flex align-items-center gap-3">
              <FaCheckDouble /> <span className="small fw-black uppercase tracking-widest">Operator Authorized</span>
           </div>
        </header>

        {error && (
           <div className="alert border-0 bg-danger-subtle text-danger p-4 rounded-4 mb-5 d-flex align-items-center gap-3 animate-slide-up">
              <FaExclamationTriangle className="h3 mb-0" />
              <div><h6 className="mb-0 fw-bold">Network Relay Failure</h6><p className="mb-0 small">{error}</p></div>
           </div>
        )}

        <div className="content-workspace animate-slide-up">
              {activeTab === 'trips' && (
                <div className="card-premium p-4 p-md-5 border-0 shadow-sm">
                  <div className="d-flex justify-content-between align-items-center mb-5 border-bottom pb-4">
                     <h3 className="fw-black text-dark-pro uppercase x-small">Departure Registry</h3>
                     <span className="badge-pro bg-primary text-white">{trips.length} SCHEDULED FLIGHTS</span>
                  </div>

                  <form onSubmit={createTrip} className="p-4 bg-light rounded-4 mb-5 border-0">
                    <h6 className="mb-4 fw-black text-muted x-small tracking-widest uppercase">Dispatch New Instance</h6>
                    <div className="row g-3">
                       <div className="col-md-6 text-start">
                          <label className="x-small fw-black text-muted ms-2 mb-1">VEHICLE IDENTITY</label>
                          <select className="form-select input-pro" required value={newTrip.bus_id} onChange={(e) => setNewTrip({ ...newTrip, bus_id: e.target.value })}>
                            <option value="">Select Coach</option>
                            {buses.map(b => <option key={b.id} value={b.id}>{b.bus_number} ({b.bus_type})</option>)}
                          </select>
                       </div>
                       <div className="col-md-6 text-start">
                          <label className="x-small fw-black text-muted ms-2 mb-1">MAPPED NETWORK ROUTE</label>
                          <select className="form-select input-pro" required value={newTrip.route_id} onChange={(e) => setNewTrip({ ...newTrip, route_id: e.target.value })}>
                            <option value="">Select Route</option>
                            {routes.map(r => <option key={r.id} value={r.id}>{r.origin.name} → {r.destination.name}</option>)}
                          </select>
                       </div>
                       <div className="col-md-3"><label className="x-small fw-black text-muted">DEPARTURE</label><input type="datetime-local" className="form-control input-pro" required value={newTrip.departure_time} onChange={(e) => setNewTrip({ ...newTrip, departure_time: e.target.value })}/></div>
                       <div className="col-md-3"><label className="x-small fw-black text-muted">DESTINED ARRIVAL</label><input type="datetime-local" className="form-control input-pro" required value={newTrip.arrival_time} onChange={(e) => setNewTrip({ ...newTrip, arrival_time: e.target.value })}/></div>
                       <div className="col-md-2"><label className="x-small fw-black text-muted">FARE RATE</label><input type="number" className="form-control input-pro" placeholder="Price" required value={newTrip.price} onChange={(e) => setNewTrip({ ...newTrip, price: e.target.value })}/></div>
                       <div className="col-md-2 text-start d-flex flex-column justify-content-center">
                          <div className="form-check">
                             <input type="checkbox" className="form-check-input" checked={newTrip.pro_rata_fare} onChange={(e) => setNewTrip({ ...newTrip, pro_rata_fare: e.target.checked })} id="pro_rata"/>
                             <label className="form-check-label x-small fw-black text-muted" htmlFor="pro_rata">DIVIDED STOPPAGE FARE</label>
                          </div>
                       </div>
                       <div className="col-md-2 pt-1"><button className="btn btn-red-pro w-100 h-100 justify-content-center shadow-sm fw-black">DISPATCH</button></div>
                    </div>
                  </form>

                  <table className="table table-hover align-middle border-0">
                     <thead>
                        <tr className="small text-muted fw-bold border-0 uppercase x-small"><th>TRAJECTORY</th><th>COACH IDENTITY</th><th>TIME WINDOW</th><th>FARE</th><th className="text-end">ACTION</th></tr>
                     </thead>
                     <tbody>
                        {trips?.map(t => (
                           <tr key={t.id}>
                              <td className="py-4">
                                 <div 
                                    className="fw-black h6 mb-0 text-dark-pro cursor-pointer hover-text-danger d-flex align-items-center gap-2"
                                    onClick={() => setExpandedChart(t.route_id)}
                                    title="View Full Route Chart"
                                 >
                                    {t.route?.origin?.name || 'Unknown'} → {t.route?.destination?.name || 'Unknown'}
                                    <FaRoute className="x-small opacity-50"/>
                                 </div>
                              </td>
                              <td><span className="badge-pro bg-light border text-dark">{t.bus?.bus_number || 'N/A'}</span></td>
                              <td className="small fw-bold text-muted-pro">{new Date(t.departure_time).toLocaleString()}</td>
                              <td className="fw-black text-danger">₹{t.price}</td>
                              <td className="text-end">
                                 <div className="d-flex gap-2 justify-content-end">
                                    <button className="btn btn-link text-primary p-0 border-0" onClick={() => setEditingTrip(t)}>EDIT</button>
                                    <button className="btn btn-link text-danger p-0 border-0" onClick={() => deleteTrip(t.id)}><FaTrash className="small"/></button>
                                 </div>
                              </td>
                           </tr>
                        ))}
                        {trips?.length === 0 && <tr><td colSpan="4" className="text-center py-5 text-muted fw-bold x-small uppercase">NO REGISTERED DEPARTURES</td></tr>}
                     </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'buses' && (
                <div className="card-premium p-4 p-md-5 border-0 shadow-sm">
                   <h3 className="fw-black text-dark-pro mb-5 border-bottom pb-4 uppercase x-small">Fleet Portfolio</h3>
                   <form onSubmit={createBus} className="p-4 bg-light rounded-4 mb-5 border-0">
                    <div className="row g-3">
                       <div className="col-md-4"><input type="text" className="form-control input-pro" placeholder="Serial Plate Number" required value={newBus.bus_number} onChange={(e) => setNewBus({ ...newBus, bus_number: e.target.value.toUpperCase() })}/></div>
                       <div className="col-md-4"><input type="text" className="form-control input-pro" placeholder="Tier (Volvo/AC Sleeper)" required value={newBus.bus_type} onChange={(e) => setNewBus({ ...newBus, bus_type: e.target.value })}/></div>
                       <div className="col-md-4 d-flex"><button className="btn btn-red-pro grow h-100 fw-black shadow-sm"><FaPlus className="me-2"/> REGISTER ASSETS</button></div>
                    </div>
                  </form>
                  <div className="row g-4">
                     {buses?.map(b => (
                        <div className="col-md-4" key={b.id}>
                           <div className="card-premium p-4 border-0 shadow-none bg-light d-flex justify-content-between align-items-center hover-up transition-all" style={{borderRadius: '24px'}}>
                              <div>
                                 <div className="fw-black text-dark h5 mb-0">{b.bus_number}</div>
                                 <div className="x-small tracking-widest fw-black text-muted uppercase mt-1">{b.bus_type}</div>
                              </div>
                              <div className="d-flex flex-column gap-2">
                                 <FaBus className="h3 opacity-10"/>
                                 <div className="d-flex gap-2">
                                    <button className="btn btn-link text-primary p-0 border-0 shadow-none" onClick={() => setEditingBus(b)}>EDIT</button>
                                    <button className="btn btn-link text-danger p-0 border-0 shadow-none" onClick={() => deleteBus(b.id)}><FaTrash className="small"/></button>
                                 </div>
                              </div>
                           </div>
                        </div>
                     ))}
                  </div>
                </div>
              )}

              {activeTab === 'earnings' && (
                 <div className="animate-slide-up">
                    <div className="row g-4 mb-5">
                       <div className="col-md-4">
                          <div className="card-premium p-4 border-0 shadow-sm bg-danger text-white">
                             <small className="fw-black tracking-widest x-small d-block mb-3 opacity-75 uppercase">NET COMMISSION YIELD</small>
                             <h2 className="fw-black mb-1">₹{(finSummary?.total_earned || 0).toFixed(2)}</h2>
                             <small className="opacity-75 h6 fw-bold">Verified Earnings Log</small>
                          </div>
                       </div>
                       <div className="col-md-4">
                          <div className="card-premium p-4 border-0 shadow-sm bg-white border">
                             <small className="fw-black tracking-widest x-small d-block mb-3 text-muted uppercase">LEDGER SETTLEMENT PENDING</small>
                             <h2 className="fw-black mb-1 text-dark">₹{(finSummary?.pending_settlement || 0).toFixed(2)}</h2>
                             <small className="text-secondary fw-bold">Admin Audit Required</small>
                          </div>
                       </div>
                       <div className="col-md-4">
                          <div className="card-premium p-4 border-0 shadow-sm bg-white border">
                             <small className="fw-black tracking-widest x-small d-block mb-3 text-muted uppercase">CONTRACT COMM. RATE</small>
                             <h2 className="fw-black mb-1 text-danger">{(finSummary?.commission_rate || 0)}%</h2>
                             <small className="text-secondary fw-bold">Regional Network Ratio</small>
                          </div>
                       </div>
                    </div>
                    <div className="card-premium p-4 p-md-5 border-0 shadow-sm">
                       <h3 className="fw-black text-dark-pro mb-5 border-bottom pb-4 uppercase x-small">Transaction Journal</h3>
                       <div className="table-responsive">
                          <table className="table table-hover align-middle border-0">
                             <thead><tr className="small text-muted fw-bold border-0 uppercase x-small"><th>IDENTITY TS</th><th>RESERVATION ID</th><th>OPERATOR PROFIT</th><th className="text-end">TREASURY STATUS</th></tr></thead>
                             <tbody>
                                {ledger?.map(l => (
                                   <tr key={l.id}>
                                      <td className="small text-muted-pro fw-bold border-0">{new Date(l.created_at).toLocaleString()}</td>
                                      <td className="fw-black border-0 text-dark">REF-{l.booking_id}-PRO</td>
                                      <td className="fw-black text-danger border-0">₹{l.commission_earned}</td>
                                      <td className="text-end border-0">
                                         <span className={`badge-pro border x-small ${l.is_settled === 'completed' ? 'bg-success text-white border-success' : 'bg-warning text-dark border-warning'}`}>
                                            {(l.is_settled || 'PENDING').toString().toUpperCase()}
                                         </span>
                                      </td>
                                   </tr>
                                ))}
                                {ledger?.length === 0 && <tr><td colSpan="4" className="text-center py-5 text-muted fw-bold x-small">NO TRANSACTION RELAYS FOUND.</td></tr>}
                             </tbody>
                          </table>
                       </div>
                    </div>
                 </div>
              )}

              {activeTab === 'profile' && (
                <div className="card-premium p-5 border-0 shadow-sm animate-slide-up bg-white">
                  <h3 className="fw-black text-dark-pro mb-4 border-bottom pb-3 uppercase x-small"><FaUserCircle className="me-2"/> Operator Identity</h3>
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

              {activeTab === 'today_travellers' && (
                <div className="card-premium p-4 p-md-5 border-0 shadow-sm animate-slide-up bg-white">
                  <div className="d-flex justify-content-between align-items-center mb-5 border-bottom pb-4">
                     <h3 className="fw-black text-dark-pro uppercase x-small"><FaUsers className="me-2"/> Today's Logistics Manifest</h3>
                  </div>

                  {todaysTravellers?.length === 0 ? (
                    <div className="text-center py-5 text-muted fw-bold x-small uppercase tracking-widest">No departures scheduled for today.</div>
                  ) : (
                    todaysTravellers?.map((trip, idx) => (
                      <div key={idx} className="mb-5 last:mb-0">
                        <div className="bg-light p-3 rounded-top-3 border-bottom-0 d-flex justify-content-between align-items-center">
                           <div>
                              <span className="badge-pro bg-dark text-white me-3">{trip.bus_number}</span>
                              <span className="fw-black text-dark-pro h6 mb-0 align-middle">{trip.route}</span>
                           </div>
                           <div className="text-end text-muted small fw-bold">
                              <FaClock className="me-1"/> {new Date(trip.departure).toLocaleTimeString()}
                           </div>
                        </div>
                        <div className="table-responsive bg-white border border-top-0 rounded-bottom-3">
                           <table className="table table-hover align-middle mb-0 border-0">
                             <thead>
                                <tr className="x-small fw-black text-muted border-0 uppercase bg-transparent">
                                  <th className="ps-4">SEAT</th>
                                  <th>TRAVELLER IDENTITY</th>
                                  <th>AGE/GENDER</th>
                                  <th>BOOKED BY</th>
                                </tr>
                             </thead>
                             <tbody>
                                {(!trip.travellers || trip.travellers.length === 0) && (
                                  <tr><td colSpan="4" className="text-center py-4 text-muted x-small uppercase tracking-widest">Empty Manifest</td></tr>
                                )}
                                {trip.travellers?.map((t, tid) => (
                                  <tr key={tid}>
                                     <td className="ps-4 fw-black text-danger border-0">{t.seat_number}</td>
                                     <td className="fw-black text-dark border-0">{t.name}</td>
                                     <td className="small text-muted fw-bold border-0">{t.age} / {t.gender}</td>
                                     <td className="small text-muted fw-bold border-0">{t.booked_by} <br/> <small>{t.phone}</small></td>
                                  </tr>
                                ))}
                             </tbody>
                           </table>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'storage' && (
                <div className="card-premium p-4 p-md-5 border-0 shadow-sm animate-slide-up bg-white">
                  <div className="d-flex justify-content-between align-items-center mb-5 border-bottom pb-4">
                     <h3 className="fw-black text-dark-pro uppercase x-small">Storage Unit Management</h3>
                     <span className="badge-pro bg-primary text-white">{storageItems?.length || 0} UNITS TRACKED</span>
                  </div>

                  {/* Add New Item */}
                  <form onSubmit={createStorageItem} className="p-4 bg-light rounded-4 mb-5 border-0">
                    <h6 className="mb-4 fw-black text-muted x-small tracking-widest uppercase">Register Internal Storage Item</h6>
                    <div className="row g-3">
                       <div className="col-md-6">
                          <input type="text" className="form-control input-pro" placeholder="Item Name / Description" required value={newStorageItem.item_name} onChange={(e) => setNewStorageItem({ ...newStorageItem, item_name: e.target.value })}/>
                       </div>
                       <div className="col-md-3">
                          <input type="number" className="form-control input-pro" placeholder="Initial Charge" value={newStorageItem.charges} onChange={(e) => setNewStorageItem({ ...newStorageItem, charges: e.target.value })}/>
                       </div>
                       <div className="col-md-3">
                          <button className="btn btn-red-pro w-100 h-100 fw-black shadow-sm">REGISTER ITEM</button>
                       </div>
                    </div>
                  </form>

                  {/* Divide Charges UI */}
                  <div className="p-4 bg-dark text-white rounded-4 mb-5 border-0">
                    <h6 className="mb-4 fw-black opacity-75 x-small tracking-widest uppercase">Bulk Charge Divider (Decide charges equally)</h6>
                    <div className="row g-3 align-items-end">
                       <div className="col-md-5">
                          <label className="x-small fw-black mb-2 opacity-50">TOTAL AMOUNT TO DIVIDE</label>
                          <input type="number" className="form-control bg-dark border-secondary text-white fw-bold py-2" placeholder="₹ Total Amount" value={totalDivideAmount} onChange={(e) => setTotalDivideAmount(e.target.value)}/>
                       </div>
                       <div className="col-md-4">
                          <div className="text-secondary x-small fw-bold mb-2">SELECTED: {selectedStorageIds.length} UNITS</div>
                          <div className="small fw-black text-warning">
                             EACH WILL BE CHARGED: ₹{selectedStorageIds.length > 0 ? (totalDivideAmount / selectedStorageIds.length).toFixed(2) : '0.00'}
                          </div>
                       </div>
                       <div className="col-md-3">
                          <button className="btn btn-warning w-100 py-2 fw-black" onClick={divideStorageCharges} disabled={selectedStorageIds.length === 0 || !totalDivideAmount}>
                             APPLY EQUAL SPLIT
                          </button>
                       </div>
                    </div>
                  </div>

                  <div className="table-responsive">
                    <table className="table table-hover align-middle border-0">
                       <thead>
                          <tr className="x-small fw-black text-muted border-0 uppercase bg-transparent">
                            <th style={{width: '50px'}}>SELECT</th>
                            <th>ITEM IDENTITY</th>
                            <th>CURRENT CHARGE</th>
                            <th>DATE RECORDED</th>
                            <th className="text-end">ACTION</th>
                          </tr>
                       </thead>
                       <tbody>
                          {storageItems.map(item => (
                            <tr key={item.id}>
                               <td className="ps-2">
                                  <input 
                                    type="checkbox" 
                                    className="form-check-input"
                                    checked={selectedStorageIds.includes(item.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) setSelectedStorageIds([...selectedStorageIds, item.id]);
                                      else setSelectedStorageIds(selectedStorageIds.filter(id => id !== item.id));
                                    }}
                                  />
                               </td>
                               <td className="fw-black text-dark">{item.item_name}</td>
                               <td className="fw-black text-danger">₹{item.charges.toFixed(2)}</td>
                               <td className="small text-muted fw-bold">{new Date(item.created_at).toLocaleDateString()}</td>
                               <td className="text-end">
                                  <button className="btn btn-link text-danger p-0 border-0" onClick={() => deleteStorageItem(item.id)}><FaTrash/></button>
                               </td>
                            </tr>
                          ))}
                          {storageItems.length === 0 && (
                            <tr><td colSpan="5" className="text-center py-5 text-muted x-small uppercase fw-black">No storage items found in registry.</td></tr>
                          )}
                       </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === 'routes' && (
                <div className="card-premium p-4 p-md-5 border-0 shadow-sm animate-slide-up bg-white">
                   <h3 className="fw-black text-dark-pro mb-5 border-bottom pb-4 uppercase x-small">Network Route Ledger</h3>
                   <div className="row g-4">
                      {routes.map(r => (
                        <div className="col-md-6" key={r.id}>
                           <div className="card-premium p-4 border shadow-none d-flex justify-content-between align-items-center">
                              <div>
                                 <div className="fw-black text-dark h6 mb-1">{r.origin.name} → {r.destination.name}</div>
                                 <div className="x-small fw-bold text-muted">{r.distance_km} KM | {r.stops.length} STOPS</div>
                              </div>
                              <div className="d-flex gap-2">
                                 <button className="btn btn-light btn-sm fw-black" onClick={() => setExpandedChart(r.id)}><FaRoute className="me-1"/> MAP</button>
                                 <button className="btn btn-outline-danger btn-sm" onClick={() => deleteRoute(r.id)}><FaTrash/></button>
                              </div>
                           </div>
                        </div>
                      ))}
                      {routes.length === 0 && <div className="text-center py-5 text-muted fw-bold">No mapped routes found.</div>}
                   </div>
                </div>
              )}

              {activeTab === 'support' && (
                 <div className="card-premium p-10 text-center shadow-none border-0 bg-transparent opacity-25">
                    <h1 className="h1 mb-4">🆘</h1>
                    <h4 className="fw-black text-dark-pro mb-3 uppercase tracking-widest">Operator Support Deck</h4>
                    <p className="text-muted fw-bold">Identity verified. Your secure terminal is being audited for maintenance.</p>
                 </div>
              )}
        </div>
      </main>
      {expandedChart && (
        <div className="modal show d-block" style={{background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(15px)', zIndex: 2100}}>
          <div className="modal-dialog modal-xl modal-dialog-centered">
            <div className="modal-content overflow-hidden border-0 bg-white p-5" style={{borderRadius: '40px'}}>
               <RouteChartViewer routeId={expandedChart} onClose={() => setExpandedChart(null)} />
            </div>
          </div>
        </div>
      )}
      {editingBus && (
        <div className="modal show d-block" style={{background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(15px)', zIndex: 2200}}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 p-5 rounded-5 shadow-lg">
               <h4 className="fw-black text-dark-pro mb-4">Edit Coach Identity</h4>
               <form onSubmit={updateBus}>
                  <div className="mb-3">
                     <label className="x-small fw-black text-muted mb-2">BUS NUMBER</label>
                     <input type="text" className="form-control input-pro" value={editingBus.bus_number} onChange={e => setEditingBus({...editingBus, bus_number: e.target.value.toUpperCase()})} required/>
                  </div>
                  <div className="mb-4">
                     <label className="x-small fw-black text-muted mb-2">COACH TIER</label>
                     <input type="text" className="form-control input-pro" value={editingBus.bus_type} onChange={e => setEditingBus({...editingBus, bus_type: e.target.value})} required/>
                  </div>
                  <div className="d-flex gap-2">
                     <button type="button" className="btn btn-light w-100 py-3 fw-black" onClick={() => setEditingBus(null)}>CANCEL</button>
                     <button type="submit" className="btn btn-red-pro w-100 py-3 fw-black">COMMIT CHANGES</button>
                  </div>
               </form>
            </div>
          </div>
        </div>
      )}

      {editingTrip && (
        <div className="modal show d-block" style={{background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(15px)', zIndex: 2200}}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 p-5 rounded-5 shadow-lg">
               <h4 className="fw-black text-dark-pro mb-4">Modify Trip Schedule</h4>
               <form onSubmit={updateTrip}>
                  <div className="row g-3">
                     <div className="col-md-6">
                        <label className="x-small fw-black text-muted mb-2">BUS IDENTITY</label>
                        <select className="form-select input-pro" value={editingTrip.bus_id} onChange={e => setEditingTrip({...editingTrip, bus_id: e.target.value})} required>
                           {buses.map(b => <option key={b.id} value={b.id}>{b.bus_number}</option>)}
                        </select>
                     </div>
                     <div className="col-md-6">
                        <label className="x-small fw-black text-muted mb-2">TARGET ROUTE</label>
                        <select className="form-select input-pro" value={editingTrip.route_id} onChange={e => setEditingTrip({...editingTrip, route_id: e.target.value})} required disabled>
                           {routes.map(r => <option key={r.id} value={r.id}>{r.origin.name} → {r.destination.name}</option>)}
                        </select>
                     </div>
                     <div className="col-md-6">
                        <label className="x-small fw-black text-muted mb-2">DEPARTURE</label>
                        <input type="datetime-local" className="form-control input-pro" value={editingTrip.departure_time.substring(0, 16)} onChange={e => setEditingTrip({...editingTrip, departure_time: e.target.value})} required/>
                     </div>
                     <div className="col-md-6">
                        <label className="x-small fw-black text-muted mb-2">ARRIVAL</label>
                        <input type="datetime-local" className="form-control input-pro" value={editingTrip.arrival_time.substring(0, 16)} onChange={e => setEditingTrip({...editingTrip, arrival_time: e.target.value})} required/>
                     </div>
                     <div className="col-md-12">
                        <label className="x-small fw-black text-muted mb-2">FARE RATE (₹)</label>
                        <input type="number" className="form-control input-pro" value={editingTrip.price} onChange={e => setEditingTrip({...editingTrip, price: e.target.value})} required/>
                     </div>
                  </div>
                  <div className="d-flex gap-2 mt-5">
                     <button type="button" className="btn btn-light w-100 py-3 fw-black" onClick={() => setEditingTrip(null)}>CANCEL</button>
                     <button type="submit" className="btn btn-red-pro w-100 py-3 fw-black">SYNC SCHEDULER</button>
                  </div>
               </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

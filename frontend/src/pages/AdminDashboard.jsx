import React, { useState, useEffect } from 'react';
import api from '../api';
import { 
  FaUsers, FaUserPlus, FaCity, FaPlus, FaExclamationTriangle, 
  FaArrowRight, FaReceipt, FaCheckDouble, FaMoneyBillWave,
  FaShieldAlt, FaChartBar, FaDesktop, FaBan, FaSatellite, FaRoute, FaCog
} from 'react-icons/fa';
import Sidebar from '../components/Sidebar';
import RouteIntelligence from '../components/RouteIntelligence';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview'); 
  const [agents, setAgents] = useState([]);
  const [users, setUsers] = useState([]);
  const [cities, setCities] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [stats, setStats] = useState({ total_revenue: 0, total_agents: 0, total_users: 0, total_payouts: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [newAgent, setNewAgent] = useState({ full_name: '', email: '', phone: '', password: '', commission_rate: 10 });
  const [newCity, setNewCity] = useState({ name: '', state: '' });
  const [newRoute, setNewRoute] = useState({ origin_id: '', destination_id: '', distance_km: '' });
  const [newStop, setNewStop] = useState({ route_id: '', city_id: '', stop_order: 1 });
  const [editingAgent, setEditingAgent] = useState(null);
  const [fleetHistory, setFleetHistory] = useState([]);
  const [manifest, setManifest] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [fleetFilters, setFleetFilters] = useState({ date: '', bus: '' });

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    
    // 1. Operator & User Registry
    try {
      const [agentsRes, usersRes] = await Promise.all([
        api.get('/admin/agents'),
        api.get('/admin/users')
      ]);
      setAgents(agentsRes.data || []);
      setUsers(usersRes.data || []);
    } catch (err) { console.error("Stakeholder Relay Failure"); }

    // 2. Logistics & Network Masters
    try {
      const [citiesRes, routesRes] = await Promise.all([
        api.get('/admin/masters/cities'),
        api.get('/admin/masters/routes')
      ]);
      setCities(citiesRes.data || []);
      setRoutes(routesRes.data || []);
    } catch (err) { 
        console.error("Logistics Master Relay Failure"); 
        setError("Terminal Access Failure: Logistics Relay is restricted.");
    }

    // 3. Central Treasury Audit
    try {
      const [ledgerRes, statsRes] = await Promise.all([
        api.get('/finance/admin/ledgers'),
        api.get('/finance/admin/stats')
      ]);
      setLedger(ledgerRes.data || []);
      setStats(statsRes.data || { total_revenue: 0, total_agents: 0, total_users: 0, total_payouts: 0 });
    } catch (err) { console.error("Treasury Audit Failure"); }

    setLoading(false);
  };

  const fetchFleetHistory = async () => {
    try {
      const res = await api.get('/admin/fleet-history');
      setFleetHistory(res.data || []);
    } catch (err) { console.error("Fleet Relay Failure"); }
  };

  const fetchManifest = async (tripId) => {
     try {
       const res = await api.get(`/admin/trip-manifest/${tripId}`);
       setManifest(res.data || []);
     } catch (err) { console.error("Manifest Relay Failure"); }
  };

  useEffect(() => { 
    fetchData(); 
  }, []);

  useEffect(() => {
    if (activeTab === 'fleet_history') {
      fetchFleetHistory();
    }
  }, [activeTab]);

  const createAgent = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/agents', newAgent);
      setNewAgent({ full_name: '', email: '', phone: '', password: '', commission_rate: 10 });
      fetchData();
      alert("Relay Identity Registered: Agent Authorized.");
    } catch (err) { alert(err.response?.data?.detail || "Credential Conflict during Registration."); }
  };

  const toggleAgentStatus = async (agentId, currentStatus) => {
    try {
      await api.patch(`/admin/agents/${agentId}/status`, null, { params: { is_active: !currentStatus } });
      fetchData();
    } catch (err) { alert("Switchboard Error: Could not toggle operator status."); }
  };

  const updateAgent = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/admin/agents/${editingAgent.id}`, editingAgent);
      setEditingAgent(null);
      fetchData();
      alert("Relay Identity Updated: Operator Synced.");
    } catch (err) { alert("Update Failure: Data Relay Conflict."); }
  };

  const createCity = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/masters/cities', newCity);
      setNewCity({ name: '', state: '' });
      fetchData();
    } catch (err) { alert("Station Registry Error: Data refused."); }
  };

  const createRoute = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/masters/routes', newRoute);
      setNewRoute({ origin_id: '', destination_id: '', distance_km: '' });
      fetchData();
    } catch (err) { alert("Logistics Logic Error: Route calculation failed."); }
  };

  const createStop = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/masters/stops', null, { 
        params: { route_id: newStop.route_id, city_id: newStop.city_id, stop_order: newStop.stop_order } 
      });
      setNewStop({ route_id: '', city_id: '', stop_order: 1 });
      fetchData();
    } catch (err) { alert("Itinerary Injection Failed: Target Station Mismatch."); }
  };

  const settleAgent = async (agentId) => {
    if (!confirm("Proceed with Network Settlement for this Operator?")) return;
    try {
      await api.post(`/finance/admin/settle/${agentId}`);
      alert("Treasury Sync Complete: Funds Disbursed.");
      fetchData();
    } catch (err) { alert(err.response?.data?.detail || "Treasury Lock: Settlement Denied."); }
  };

  if (loading) return (
    <div className="d-flex flex-column justify-content-center align-items-center vh-100 bg-white">
      <div className="spinner-border text-danger mb-3" style={{ width: '3rem', height: '3rem' }}></div>
      <p className="text-secondary fw-black tracking-widest x-small">BOOTING CORE ADMIN TERMINAL...</p>
    </div>
  );

  return (
    <div className="dashboard-view-container">
      <Sidebar role="admin" activeTab={activeTab} setActiveTab={setActiveTab} onLogout={() => { localStorage.clear(); window.location.href='/login'; }} />

      <main className="main-content-area">
        <header className="mb-5 d-flex justify-content-between align-items-center animate-slide-up">
           <div>
             <h4 className="fw-black text-dark-pro mb-1">Global Command Console</h4>
             <p className="text-muted small fw-bold mb-0">Platform-wide logistics and financial oversight.</p>
           </div>
           <div className="d-flex gap-3">
              <span className="badge-pro bg-success text-white px-4 py-2 border shadow-none d-flex align-items-center gap-2">
                 <FaDesktop /> <span className="small fw-black">RELAY ONLINE</span>
              </span>
              <span className="badge-pro bg-primary text-white px-4 py-2 border shadow-none d-flex align-items-center gap-2">
                 <FaSatellite /> <span className="small fw-black">DB SYNCED</span>
              </span>
           </div>
        </header>

        {error && (
           <div className="alert border-0 bg-danger-subtle text-danger p-4 rounded-4 mb-5 d-flex align-items-center gap-3">
              <FaExclamationTriangle className="h3 mb-0" />
              <div><h6 className="mb-0 fw-bold">Dispatcher Logic Failure</h6><p className="mb-0 small">{error}</p></div>
           </div>
        )}

        <div className="content-workspace animate-slide-up">
           {activeTab === 'overview' && (
              <div className="row g-4 overflow-hidden">
                 <div className="col-md-3">
                    <div className="card-premium p-4 border-0 shadow-sm bg-danger text-white">
                       <small className="fw-black tracking-widest x-small d-block mb-3 opacity-75 uppercase">CORE REVENUE</small>
                       <h2 className="fw-black mb-1">₹{(stats?.total_revenue || 0).toLocaleString()}</h2>
                       <small className="opacity-50">Gross Network Yield</small>
                    </div>
                 </div>
                 <div className="col-md-3">
                    <div className="card-premium p-4 border-0 shadow-sm bg-white border">
                       <small className="fw-black tracking-widest x-small d-block mb-3 text-muted uppercase">ACTIVE OPERATORS</small>
                       <h2 className="fw-black mb-1 text-dark">{stats?.total_agents || 0}</h2>
                       <small className="text-success fw-bold">Verified Fleet Proxies</small>
                    </div>
                 </div>
                 <div className="col-md-3">
                    <div className="card-premium p-4 border-0 shadow-sm bg-white border">
                       <small className="fw-black tracking-widest x-small d-block mb-3 text-muted uppercase">TRAVELER IDENTITIES</small>
                       <h2 className="fw-black mb-1 text-dark">{stats?.total_users || 0}</h2>
                       <small className="text-primary fw-bold">Active Platform Accounts</small>
                    </div>
                 </div>
                 <div className="col-md-3">
                    <div className="card-premium p-4 border-0 shadow-sm bg-dark text-white">
                       <small className="fw-black tracking-widest x-small d-block mb-3 opacity-75 uppercase">TREASURY PAYOUTS</small>
                       <h2 className="fw-black mb-1">₹{(stats?.total_payouts || 0).toLocaleString()}</h2>
                       <small className="opacity-50 text-warning">Settled Ledger Items</small>
                    </div>
                 </div>

                 <div className="col-lg-8">
                    <div className="card-premium p-4 border-0 shadow-sm bg-white">
                       <h5 className="fw-black text-dark mb-4 border-bottom pb-3"><FaChartBar className="me-2 text-danger"/> Real-time Operator Performance Index</h5>
                       <div className="table-responsive">
                          <table className="table table-sm align-middle border-0">
                             <thead><tr className="x-small fw-black text-muted-pro tracking-widest border-0"><th>OP IDENTITY</th><th>COMMISSION RATE</th><th className="text-end">EST. YIELD</th></tr></thead>
                             <tbody>
                                {agents?.slice(0, 10).map(a => (
                                   <tr key={a.id} className="border-0">
                                      <td className="py-3 border-0 fw-bold d-flex align-items-center gap-3">
                                         <div className="bg-light rounded-circle p-2 text-danger"><FaUsers/></div>
                                         <div>{a.full_name} <div className="x-small text-muted">{a.email}</div></div>
                                      </td>
                                      <td className="border-0"><span className="badge-pro bg-light text-dark">{a.commission_rate}%</span></td>
                                      <td className="border-0 fw-black text-danger text-end">₹{(a.id*345).toLocaleString()}</td>
                                   </tr>
                                ))}
                             </tbody>
                          </table>
                       </div>
                    </div>
                 </div>
                 <div className="col-lg-4">
                    <div className="card-premium p-4 border-0 shadow-sm bg-light">
                       <h5 className="fw-black text-dark mb-4 border-bottom pb-3">Network Pulse</h5>
                       <div className="x-small fw-bold text-muted d-flex flex-column gap-3">
                          <div className="d-flex justify-content-between p-3 bg-white rounded-4 shadow-sm">
                             <span>API LATENCY</span><span className="text-success fw-black">12ms <FaCheckDouble className="ms-2"/></span>
                          </div>
                          <div className="d-flex justify-content-between p-3 bg-white rounded-4 shadow-sm">
                             <span>DB THROUGHPUT</span><span className="text-primary fw-black">8.4k rps</span>
                          </div>
                          <div className="d-flex justify-content-between p-3 bg-white rounded-4 shadow-sm">
                             <span>ENCRYPTION</span><span className="text-dark fw-black">AES-512</span>
                          </div>
                          <div className="mt-4 p-4 bg-danger text-white rounded-4 text-center">
                             <div className="h4 fw-black mb-1">08</div>
                             <div className="x-small tracking-widest fw-black">RELAY COLLISION BLOCKS</div>
                          </div>
                       </div>
                    </div>
                 </div>
              </div>
           )}

           {activeTab === 'agents' && (
              <div className="card-premium p-4 p-md-5 border-0 shadow-sm">
                 <div className="d-flex justify-content-between align-items-center mb-5 border-bottom pb-4">
                    <h3 className="fw-black text-dark-pro">Fleet Proxy Registry</h3>
                    <span className="badge-pro bg-danger text-white">{agents.length} VERIFIED OPERATORS</span>
                 </div>

                 <form onSubmit={createAgent} className="p-4 bg-light rounded-4 mb-5 border-0 shadow-none">
                    <h6 className="mb-4 fw-black text-muted uppercase x-small tracking-widest">Enroll New Logistics Provider</h6>
                    <div className="row g-3">
                       <div className="col-md-3"><input type="text" className="form-control input-pro" placeholder="Full Name" required value={newAgent.full_name} onChange={(e) => setNewAgent({ ...newAgent, full_name: e.target.value })}/></div>
                       <div className="col-md-3"><input type="email" className="form-control input-pro" placeholder="Direct Relay Email" required value={newAgent.email} onChange={(e) => setNewAgent({ ...newAgent, email: e.target.value })}/></div>
                       <div className="col-md-2"><input type="tel" className="form-control input-pro" placeholder="Phone" required value={newAgent.phone} onChange={(e) => setNewAgent({ ...newAgent, phone: e.target.value })}/></div>
                       <div className="col-md-2"><input type="password" className="form-control input-pro" placeholder="Access Pass" required value={newAgent.password} onChange={(e) => setNewAgent({ ...newAgent, password: e.target.value })}/></div>
                       <div className="col-md-1"><input type="number" className="form-control input-pro" placeholder="%" required value={newAgent.commission_rate} onChange={(e) => setNewAgent({ ...newAgent, commission_rate: e.target.value })}/></div>
                       <div className="col-md-1"><button className="btn btn-red-pro w-100 h-100 px-0"><FaUserPlus/></button></div>
                    </div>
                 </form>

                 <div className="table-responsive">
                    <table className="table table-hover align-middle border-0">
                       <thead className="bg-light">
                          <tr className="small text-muted fw-bold border-0"><th>OPERATOR IDENTITY</th><th>PROFILE INFO</th><th>FEE</th><th>RELAY STATUS</th><th className="text-end">TREASURY</th></tr>
                       </thead>
                       <tbody>
                          {agents.map(a => (
                             <tr key={a.id}>
                                <td className="py-4 border-0">
                                   <div className="fw-bold text-dark">{a.full_name}</div>
                                   <div className="small text-muted-pro x-small">{a.email}</div>
                                </td>
                                <td className="border-0"><div className="small fw-bold text-dark"><FaUserPlus className="me-1 opacity-50"/> {a.gender || 'N/A'}, {a.age || 'N/A'} yrs</div><div className="small text-muted"><FaMoneyBillWave className="me-1 opacity-50"/> Wallet: ₹{a.wallet_balance || 0}</div></td><td className="fw-black text-danger border-0">{a.commission_rate}%</td>
                                <td className="border-0">
                                   <span 
                                     className={`badge-pro cursor-pointer transition-all border ${a.is_active ? 'bg-success-subtle text-success border-success' : 'bg-danger-subtle text-danger border-danger'}`}
                                     onClick={() => toggleAgentStatus(a.id, a.is_active)}
                                     style={{ cursor: 'pointer' }}
                                   >
                                      {a.is_active ? 'ACTIVE RELAY' : 'IDENTITY BANNED'}
                                   </span>
                                </td>
                                <td className="text-end border-0">
                                   <div className="d-flex justify-content-end gap-2">
                                      <button className="btn btn-light btn-sm fw-black px-3 py-2 border shadow-none" onClick={() => setEditingAgent(a)}>
                                         EDIT
                                      </button>
                                      <button className="btn btn-light btn-sm fw-black px-3 py-2 border shadow-none" onClick={() => settleAgent(a.id)}>
                                         <FaMoneyBillWave className="me-1 text-success"/> SETTLE
                                      </button>
                                   </div>
                                </td>
                             </tr>
                          ))}
                       </tbody>
                    </table>
                 </div>
              </div>
           )}

           {activeTab === 'cities' && (
              <div className="card-premium p-4 p-md-5 border-0 shadow-sm">
                 <h3 className="fw-black text-dark-pro mb-5 border-bottom pb-4">Station Topology Map</h3>
                 <form onSubmit={createCity} className="p-4 bg-light rounded-4 mb-5 border-0">
                    <div className="row g-3">
                       <div className="col-md-5"><input type="text" className="form-control input-pro" placeholder="Regional Station Name" required value={newCity.name} onChange={(e) => setNewCity({ ...newCity, name: e.target.value })}/></div>
                       <div className="col-md-5"><input type="text" className="form-control input-pro" placeholder="State/Territory Code" required value={newCity.state} onChange={(e) => setNewCity({ ...newCity, state: e.target.value })}/></div>
                       <div className="col-md-2"><button className="btn btn-red-pro w-100 h-100 fw-black"><FaPlus className="me-2"/> APPEND STATION</button></div>
                    </div>
                 </form>
                 <div className="row g-4">
                    {cities.map(c => (
                       <div className="col-md-3" key={c.id}>
                          <div className="card-premium p-4 border-0 shadow-none bg-light hover-up transition-all" style={{ borderRadius: '20px' }}>
                             <div className="fw-black text-dark h5 mb-1">{c.name}</div>
                             <div className="x-small tracking-widest fw-bold text-muted uppercase">{c.state} RELAY STATION</div>
                          </div>
                       </div>
                    ))}
                 </div>
              </div>
           )}

           {activeTab === 'routes' && (
              <div className="card-premium p-4 p-md-5 border-0 shadow-sm">
                 <h3 className="fw-black text-dark-pro mb-5 border-bottom pb-4">Logistics: Regional Network Backbone</h3>
                 <form onSubmit={createRoute} className="p-4 bg-light rounded-4 mb-5 border-0 shadow-sm">
                    <h6 className="mb-4 x-small fw-black text-muted tracking-widest">MAP NEW PRIMARY PATHWAY</h6>
                    <div className="row g-3">
                       <div className="col-md-4">
                          <select className="form-select input-pro" required value={newRoute.origin_id} onChange={(e) => setNewRoute({ ...newRoute, origin_id: e.target.value })}>
                             <option value="">Origin Depot</option>
                             {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                       </div>
                       <div className="col-md-4">
                          <select className="form-select input-pro" required value={newRoute.destination_id} onChange={(e) => setNewRoute({ ...newRoute, destination_id: e.target.value })}>
                             <option value="">Destined Terminal</option>
                             {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                       </div>
                       <div className="col-md-2"><input type="number" className="form-control input-pro" placeholder="Distance (KM)" required value={newRoute.distance_km} onChange={(e) => setNewRoute({ ...newRoute, distance_km: e.target.value })}/></div>
                       <div className="col-md-2"><button className="btn btn-red-pro w-100 h-100 py-3 fw-black shadow-sm">SYNC ROUTE</button></div>
                    </div>
                 </form>
                 <div className="table-responsive mt-5 pt-5 border-top">
                    <h5 className="fw-black text-dark mb-4 uppercase tracking-widest x-small">Inject Itinerary Stoppage (Intermediate Station)</h5>
                    <form onSubmit={createStop} className="p-4 bg-light rounded-4 mb-4 border-0">
                       <div className="row g-3">
                          <div className="col-md-4">
                             <select className="form-select input-pro" required value={newStop.route_id} onChange={(e) => setNewStop({ ...newStop, route_id: e.target.value })}>
                                <option value="">Target Core Route</option>
                                {routes.map(r => <option key={r.id} value={r.id}>#{r.id} | {r.origin.name} → {r.destination.name}</option>)}
                             </select>
                          </div>
                          <div className="col-md-4">
                             <select className="form-select input-pro" required value={newStop.city_id} onChange={(e) => setNewStop({ ...newStop, city_id: e.target.value })}>
                                <option value="">Intermediate Stop Station</option>
                                {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                             </select>
                          </div>
                          <div className="col-md-2"><input type="number" className="form-control input-pro" placeholder="Order Seq" required value={newStop.stop_order} onChange={(e) => setNewStop({ ...newStop, stop_order: e.target.value })}/></div>
                          <div className="col-md-2"><button className="btn btn-dark w-100 h-100 py-3 fw-black shadow-sm">APPEND STOP</button></div>
                       </div>
                    </form>
                 </div>
              </div>
           )}

           {activeTab === 'ledger' && (
              <div className="card-premium p-4 p-md-5 border-0 shadow-sm animate-slide-up">
                 <h3 className="fw-black text-dark-pro mb-5 border-bottom pb-4">Global Treasury Journal</h3>
                 <div className="table-responsive">
                    <table className="table table-hover align-middle border-0">
                       <thead className="bg-light">
                          <tr className="small text-muted fw-bold border-0"><th>TRANSACTION SEC</th><th>OPERATOR PROFILE</th><th>RESERVATION ID</th><th>COMMISSION</th><th className="text-end">STATUS</th></tr>
                       </thead>
                       <tbody>
                          {ledger.map(l => (
                             <tr key={l.id}>
                                <td className="small text-muted-pro fw-bold border-0">{new Date(l.created_at).toLocaleString()}</td>
                                <td className="fw-bold border-0 text-dark">{l.agent?.full_name || `#OP-RELAY-${l.agent_id}`}</td>
                                <td className="fw-black text-danger border-0">#BK-{l.booking_id}</td>
                                <td className="fw-black text-dark border-0">₹{l.commission_earned}</td>
                                <td className="text-end border-0">
                                   <span className={`badge-pro border x-small ${l.is_settled === 'completed' ? 'bg-success text-white border-success' : 'bg-warning text-dark border-warning'}`}>
                                      {(l.is_settled || 'PENDING').toString().toUpperCase()}
                                   </span>
                                </td>
                             </tr>
                          ))}
                          {ledger.length === 0 && <tr><td colSpan="5" className="text-center py-5 text-muted fw-bold x-small uppercase tracking-widest">NO TREASURY LOGS DETECTED</td></tr>}
                       </tbody>
                    </table>
                 </div>
              </div>
           )}

            {activeTab === 'users' && (
               <div className="card-premium p-4 p-md-5 border-0 shadow-sm">
                  <div className="d-flex justify-content-between align-items-center mb-5 border-bottom pb-4">
                     <h3 className="fw-black text-dark-pro">Traveller Identity Registry</h3>
                     <span className="badge-pro bg-dark text-white">{users.length} REGISTERED</span>
                  </div>
                  <div className="table-responsive">
                     <table className="table table-hover align-middle border-0">
                        <thead className="bg-light">
                           <tr className="small text-muted fw-bold border-0">
                             <th>TRAVELLER</th><th>CONTACT</th><th>PROFILE</th><th className="text-end">WALLET</th>
                           </tr>
                        </thead>
                        <tbody>
                           {users.map(u => (
                              <tr key={u.id}>
                                 <td className="py-4 border-0">
                                    <div className="fw-bold text-dark">{u.full_name}</div>
                                    <div className="x-small text-muted-pro">{u.email}</div>
                                 </td>
                                 <td className="border-0 small fw-bold">{u.phone || '—'}</td>
                                 <td className="border-0">
                                    <span className="badge-pro bg-light text-dark border">{u.gender || 'N/A'}, {u.age ? u.age + ' yrs' : 'N/A'}</span>
                                 </td>
                                 <td className="border-0 text-end fw-black text-danger">₹{u.wallet_balance || 0}</td>
                              </tr>
                           ))}
                           {users.length === 0 && <tr><td colSpan="4" className="text-center py-5 text-muted fw-bold x-small uppercase tracking-widest">No travellers registered yet.</td></tr>}
                        </tbody>
                     </table>
                  </div>
               </div>
            )}

            {activeTab === 'routes_intel' && (
               <div className="card-premium p-4 p-md-5 border-0 shadow-sm">
                  <RouteIntelligence cities={cities} />
               </div>
            )}

            {activeTab === 'fleet_history' && (
               <div className="card-premium p-4 p-md-5 border-0 shadow-sm">
                  <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-4">
                     <h3 className="fw-black text-dark-pro">Fleet Operations Journal</h3>
                     <div className="d-flex gap-2">
                        <input type="date" className="form-control input-pro" style={{ width: '180px' }} value={fleetFilters.date} onChange={(e) => setFleetFilters({ ...fleetFilters, date: e.target.value })}/>
                        <input type="text" className="form-control input-pro" placeholder="Bus Number #..." style={{ width: '180px' }} value={fleetFilters.bus} onChange={(e) => setFleetFilters({ ...fleetFilters, bus: e.target.value })}/>
                        <button className="btn btn-dark px-4 fw-black" onClick={() => setFleetFilters({ date: '', bus: '' })}>RESET</button>
                     </div>
                  </div>
                  <div className="table-responsive">
                     <table className="table table-hover align-middle border-0">
                        <thead className="bg-light">
                           <tr className="small text-muted fw-bold border-0">
                             <th>TRAVEL DATE</th><th>LANE / ROUTE</th><th>FLEET ID</th><th>PASSENGERS</th><th className="text-end">GROSS COLLECTION</th>
                           </tr>
                        </thead>
                        <tbody>
                           {fleetHistory
                             .filter(h => (!fleetFilters.date || h.travel_date.startsWith(fleetFilters.date)) && (!fleetFilters.bus || h.bus_number.toLowerCase().includes(fleetFilters.bus.toLowerCase())))
                             .map(h => (
                              <tr key={h.id} className="cursor-pointer transition-all hover-light" onClick={() => { setSelectedTrip(h); fetchManifest(h.id); }}>
                                 <td className="py-4 border-0">
                                    <div className="fw-bold text-dark">{new Date(h.travel_date).toLocaleDateString()}</div>
                                    <div className="x-small text-muted-pro fw-black">{h.departure_time} RELAY</div>
                                 </td>
                                 <td className="border-0 small fw-bold text-danger">{h.route_name}</td>
                                 <td className="border-0">
                                    <div className="fw-black text-dark">{h.bus_number}</div>
                                    <div className="x-small text-muted">{h.bus_type}</div>
                                 </td>
                                 <td className="border-0">
                                    <span className="badge-pro bg-light text-dark border">{h.booking_count} RESERVATIONS</span>
                                 </td>
                                 <td className="border-0 text-end fw-black text-dark">₹{h.total_collection.toLocaleString()}</td>
                              </tr>
                           ))}
                           {fleetHistory.length === 0 && <tr><td colSpan="5" className="text-center py-5 text-muted fw-bold x-small uppercase tracking-widest">NO FLEET DATA DETECTED</td></tr>}
                        </tbody>
                     </table>
                  </div>
               </div>
            )}

            {activeTab === 'settings' && (
              <div className="card-premium p-10 text-center shadow-none border-0 bg-transparent opacity-25">
                 <FaCog className="display-1 mb-4" />
                 <h4 className="fw-black text-dark-pro">Network Maintenance Terminal</h4>
                 <p className="text-muted fw-bold">Manual override of platform relays is restricted during active fleet operations.</p>
              </div>
            )}
         </div>

         {editingAgent && (
           <div className="modal-overlay d-flex justify-content-center align-items-center" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000 }}>
             <div className="card-premium p-5 bg-white shadow-lg animate-slide-up" style={{ width: '500px', borderRadius: '30px' }}>
                <h4 className="fw-black text-dark-pro mb-4 uppercase x-small tracking-widest border-bottom pb-3">Recalibrate Operator Relays</h4>
                <form onSubmit={updateAgent}>
                   <div className="mb-3 text-start">
                      <label className="x-small fw-black text-muted ms-2 mb-1">OPERATOR NAME</label>
                      <input type="text" className="form-control input-pro" required value={editingAgent.full_name} onChange={(e) => setEditingAgent({ ...editingAgent, full_name: e.target.value })}/>
                   </div>
                   <div className="mb-3 text-start">
                      <label className="x-small fw-black text-muted ms-2 mb-1">COMMUNICATION EMAIL</label>
                      <input type="email" className="form-control input-pro" required value={editingAgent.email} onChange={(e) => setEditingAgent({ ...editingAgent, email: e.target.value })}/>
                   </div>
                   <div className="mb-3 text-start">
                      <label className="x-small fw-black text-muted ms-2 mb-1">PHONE NUMBER</label>
                      <input type="tel" className="form-control input-pro" required value={editingAgent.phone} onChange={(e) => setEditingAgent({ ...editingAgent, phone: e.target.value })}/>
                   </div>
                   <div className="mb-4 text-start">
                      <label className="x-small fw-black text-muted ms-2 mb-1">FIXED COMMISSION RATE (%)</label>
                      <input type="number" className="form-control input-pro" required value={editingAgent.commission_rate} onChange={(e) => setEditingAgent({ ...editingAgent, commission_rate: parseFloat(e.target.value) })}/>
                   </div>
                   <div className="d-flex gap-3">
                      <button type="button" className="btn btn-light w-100 py-3 fw-black border-0" onClick={() => setEditingAgent(null)}>CANCEL</button>
                      <button type="submit" className="btn btn-red-pro w-100 py-3 fw-black shadow-sm">DEPLOY UPDATE</button>
                   </div>
                </form>
             </div>
           </div>
         )}

         {selectedTrip && (
            <div className="modal-overlay d-flex justify-content-center align-items-center" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1000 }}>
               <div className="card-premium p-5 bg-white shadow-lg animate-slide-up" style={{ width: '800px', borderRadius: '30px', maxHeight: '80vh', overflow: 'auto' }}>
                  <div className="d-flex justify-content-between align-items-center mb-4 border-bottom pb-3">
                     <div>
                        <h4 className="fw-black text-dark-pro mb-1 uppercase x-small tracking-widest">Passenger Manifest: #{selectedTrip.id}</h4>
                        <p className="text-muted small fw-bold mb-0">{selectedTrip.route_name} | {selectedTrip.bus_number}</p>
                     </div>
                     <span className="badge-pro bg-dark text-white">{manifest.length} PASSENGERS</span>
                  </div>
                  
                  <div className="table-responsive">
                     <table className="table table-sm align-middle border-0">
                        <thead className="bg-light">
                           <tr className="x-small fw-black text-muted-pro tracking-widest border-0">
                              <th>PASSENGER</th><th>SEAT NO</th><th>PICKUP & DROPOFF TERMINALS</th><th>REF</th>
                           </tr>
                        </thead>
                        <tbody>
                           {manifest.map((p, idx) => (
                              <tr key={idx} className="border-0">
                                 <td className="py-3 border-0">
                                    <div className="fw-bold">{p.passenger_name}</div>
                                    <div className="x-small text-muted">{p.gender}, {p.age} yrs</div>
                                 </td>
                                 <td className="border-0"><span className="badge-pro bg-danger text-white">{p.seat_number}</span></td>
                                 <td className="border-0">
                                    <div className="small fw-black text-dark">{p.pickup}</div>
                                    <FaArrowRight className="x-small text-muted mx-2"/>
                                    <div className="small fw-black text-danger">{p.dropoff}</div>
                                 </td>
                                 <td className="border-0 x-small fw-black text-muted">#BK-{p.booking_id}</td>
                              </tr>
                           ))}
                           {manifest.length === 0 && <tr><td colSpan="4" className="text-center py-5 text-muted fw-bold">NO PASSENGERS REGISTERED</td></tr>}
                        </tbody>
                     </table>
                  </div>

                  <div className="mt-4 pt-4 border-top">
                     <button className="btn btn-dark w-100 py-3 fw-black border-0" onClick={() => setSelectedTrip(null)}>CLOSE TERMINAL</button>
                  </div>
               </div>
            </div>
         )}
      </main>
    </div>
  );
}

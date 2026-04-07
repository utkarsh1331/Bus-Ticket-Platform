import React, { useState, useEffect } from 'react';
import api from '../api';
import { useNavigate } from 'react-router-dom';
import { FaBus, FaMapMarkerAlt, FaCalendarAlt, FaSearch, FaArrowRight, FaShieldAlt, FaClock, FaCheckCircle } from 'react-icons/fa';
import Navbar from '../components/Navbar';



export default function Home() {
  const navigate = useNavigate();
  const [cities, setCities] = useState([]);
  const [searchParams, setSearchParams] = useState({ 
    origin_id: '', 
    destination_id: '', 
    travel_date: new Date().toISOString().split('T')[0] 
  });

  useEffect(() => {
    api.get('/admin/masters/cities').then(res => setCities(res.data)).catch(err => console.error(err));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchParams.origin_id || !searchParams.destination_id || !searchParams.travel_date) {
      alert("Please specify travel parameters.");
      return;
    }
    navigate(`/search?origin=${searchParams.origin_id}&destination=${searchParams.destination_id}&date=${searchParams.travel_date}`);
  };

  return (
    <div className="home-container">
      <Navbar />
      
      {/* Hero Section */}
      <section className="hero-section text-center py-5 bg-white overflow-hidden" style={{marginTop: '100px'}}>
         <div className="container py-5 animate-slide-up">
            <h1 className="display-3 fw-black text-dark-pro mb-3">Next-Generation <span className="text-danger">Bus Logistics</span></h1>
            <p className="lead fw-bold text-muted-pro mb-5">Enterprise-grade network for seamless regional travel.</p>
            
            {/* Search Console */}
            <div className="card-premium p-4 p-md-5 border-0 shadow-lg mx-auto" style={{maxWidth: '1100px', borderRadius: '40px', background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)'}}>
               <form onSubmit={handleSearch} className="row g-3 align-items-center">
                  <div className="col-md-3 text-start">
                     <label className="x-small fw-black tracking-widest text-muted-pro ms-2 mb-2">ORIGIN</label>
                     <div className="input-group input-group-lg border-0 shadow-none bg-light rounded-4 px-3 py-1">
                        <span className="input-group-text bg-transparent border-0 text-danger"><FaMapMarkerAlt /></span>
                        <select className="form-select bg-transparent border-0 fw-bold shadow-none" required value={searchParams.origin_id} onChange={(e) => setSearchParams({...searchParams, origin_id: e.target.value})}>
                           <option value="">Source Station</option>
                           {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                     </div>
                  </div>
                  <div className="col-md-1 d-none d-md-flex justify-content-center pt-4">
                     <FaArrowRight className="h4 text-muted opacity-25" />
                  </div>
                  <div className="col-md-3 text-start">
                     <label className="x-small fw-black tracking-widest text-muted-pro ms-2 mb-2">DESTINATION</label>
                     <div className="input-group input-group-lg border-0 shadow-none bg-light rounded-4 px-3 py-1">
                        <span className="input-group-text bg-transparent border-0 text-danger"><FaMapMarkerAlt /></span>
                        <select className="form-select bg-transparent border-0 fw-bold shadow-none" required value={searchParams.destination_id} onChange={(e) => setSearchParams({...searchParams, destination_id: e.target.value})}>
                           <option value="">Arrival Station</option>
                           {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                     </div>
                  </div>
                  <div className="col-md-3 text-start">
                     <label className="x-small fw-black tracking-widest text-muted-pro ms-2 mb-2">DATE</label>
                     <div className="input-group input-group-lg border-0 shadow-none bg-light rounded-4 px-3 py-1">
                        <span className="input-group-text bg-transparent border-0 text-danger"><FaCalendarAlt /></span>
                        <input type="date" className="form-control bg-transparent border-0 fw-bold shadow-none" required value={searchParams.travel_date} onChange={(e) => setSearchParams({...searchParams, travel_date: e.target.value})} />
                     </div>
                  </div>
                  <div className="col-md-2 pt-4">
                     <button className="btn btn-red-pro btn-lg w-100 h-100 py-3 rounded-4 shadow-none fw-black"><FaSearch className="me-2"/> SEARCH</button>
                  </div>
               </form>
            </div>
         </div>
      </section>

      {/* Trust Section */}
      <section className="py-5 bg-white">
         <div className="container">
            <div className="row g-4 text-center justify-content-center">
               <div className="col-md-3">
                  <div className="card-premium p-4 border border-light h-100">
                     <FaShieldAlt className="h2 text-danger mb-4 opacity-50" />
                     <h6 className="fw-black mb-2">Verified Operators</h6>
                     <p className="small text-muted mb-0 fw-bold">Enterprise fleet with active safety insurance.</p>
                  </div>
               </div>
               <div className="col-md-3">
                  <div className="card-premium p-4 border border-light h-100">
                     <FaClock className="h2 text-danger mb-4 opacity-50" />
                     <h6 className="fw-black mb-2">Live Tracking</h6>
                     <p className="small text-muted mb-0 fw-bold">GPS synchronized departures and status logs.</p>
                  </div>
               </div>
               <div className="col-md-3">
                  <div className="card-premium p-4 border border-light h-100">
                     <FaCheckCircle className="h2 text-danger mb-4 opacity-50" />
                     <h6 className="fw-black mb-2">Instant Ticketing</h6>
                     <p className="small text-muted mb-0 fw-bold">Secure digital boarding passes upon confirmation.</p>
                  </div>
               </div>
            </div>
         </div>
      </section>

      {/* Popular Routes */}
      <section className="py-10 bg-light">
          <div className="container">
             <h4 className="fw-black text-dark-pro mb-5 text-center uppercase tracking-widest x-small">Bestselling Network Routes</h4>
             <div className="row g-4">
                {[
                   { from: 'Mumbai', to: 'Pune', fare: 450 },
                   { from: 'Pune', to: 'Bangalore', fare: 850 },
                   { from: 'Bangalore', to: 'Hyderabad', fare: 950 },
                   { from: 'Hyderabad', to: 'Mumbai', fare: 1150 }
                ].map((r, i) => (
                   <div className="col-lg-3 col-md-6" key={i}>
                      <div className="card-premium p-4 border shadow-sm bg-white hover-up transition-all cursor-pointer">
                         <div className="d-flex justify-content-between align-items-center mb-3">
                            <span className="fw-black h6 mb-0 text-dark-pro">{r.from}</span>
                            <FaArrowRight className="text-danger opacity-25" />
                            <span className="fw-black h6 mb-0 text-dark-pro">{r.to}</span>
                         </div>
                         <div className="d-flex justify-content-between align-items-center border-top pt-3">
                            <span className="x-small fw-bold text-muted">STARTS AT</span>
                            <span className="fw-black text-danger">₹{r.fare}</span>
                         </div>
                      </div>
                   </div>
                ))}
             </div>
          </div>
      </section>
    </div>
  );
}
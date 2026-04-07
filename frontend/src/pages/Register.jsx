import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { FaBus, FaUser, FaEnvelope, FaPhone, FaLock, FaUserPlus, FaSuitcase, FaUserCheck } from 'react-icons/fa';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export default function Register() {
  const [formData, setFormData] = useState({ full_name: '', email: '', phone: '', password: '', role: 'user' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      await axios.post(`${API_URL}/auth/register`, formData);
      alert("Registration successful! Welcome to BusPro.");
      navigate('/login');
    } catch (err) {
      const msg = err.response?.data?.detail;
      if (Array.isArray(msg)) {
        setError(msg.map(e => `${e.loc.join('.')}: ${e.msg}`).join(', '));
      } else {
        setError(msg || 'Registration failed. Try a different email/phone.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center min-vh-100 bg-light py-5">
      <div className="card-premium p-4 p-md-5 w-100 animate-slide-up mx-3" style={{ maxWidth: '640px', backgroundColor: 'white' }}>
        <div className="text-center mb-5">
           <div className="h1 fw-black text-danger mb-2" onClick={() => navigate('/')} style={{cursor: 'pointer'}}><FaBus className="me-2"/> BusPro</div>
           <p className="text-muted small fw-black tracking-widest text-uppercase">Establish Your Travel Identity</p>
        </div>

        {error && <div className="alert border-0 bg-danger bg-opacity-10 text-danger small p-4 mb-4 rounded-4 text-center fw-bold animate-slide-up">{error}</div>}

        <div className="d-flex gap-3 mb-5 p-2 bg-light rounded-4">
           <button 
             type="button"
             className={`btn flex-grow-1 py-3 border-0 transition-all fw-black d-flex align-items-center justify-content-center gap-2 ${formData.role === 'user' ? 'bg-white shadow-sm text-danger rounded-3' : 'text-muted'}`}
             onClick={() => setFormData({ ...formData, role: 'user' })}
           >
             <FaUserCheck /> TRAVELER
           </button>
           <button 
             type="button"
             className={`btn flex-grow-1 py-3 border-0 transition-all fw-black d-flex align-items-center justify-content-center gap-2 ${formData.role === 'agent' ? 'bg-white shadow-sm text-danger rounded-3' : 'text-muted'}`}
             onClick={() => setFormData({ ...formData, role: 'agent' })}
           >
             <FaSuitcase /> BUS OPERATOR
           </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="row g-4 mb-5">
             <div className="col-12">
                <label className="text-muted fw-bold x-small tracking-widest d-block mb-2 text-uppercase">Legal Full Name</label>
                <div className="input-group">
                   <span className="input-group-text bg-transparent border-0 text-muted px-4"><FaUser /></span>
                   <input type="text" className="form-control input-pro border-0 py-3 shadow-none fw-bold" placeholder="Alan Turing" required 
                      value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} />
                </div>
             </div>
             <div className="col-md-6">
                <label className="text-muted fw-bold x-small tracking-widest d-block mb-2 text-uppercase">Email Identity</label>
                <div className="input-group">
                   <span className="input-group-text bg-transparent border-0 text-muted px-4"><FaEnvelope /></span>
                   <input type="email" className="form-control input-pro border-0 py-3 shadow-none fw-bold" placeholder="name@domain.com" required 
                      value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                </div>
             </div>
             <div className="col-md-6">
                <label className="text-muted fw-bold x-small tracking-widest d-block mb-2 text-uppercase">Mobile Protocol</label>
                <div className="input-group">
                   <span className="input-group-text bg-transparent border-0 text-muted px-4"><FaPhone /></span>
                   <input type="tel" className="form-control input-pro border-0 py-3 shadow-none fw-bold" placeholder="+91 00000 00000" required 
                      value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
                </div>
             </div>
             <div className="col-12">
                <label className="text-muted fw-bold x-small tracking-widest d-block mb-2 text-uppercase">Access Key</label>
                <div className="input-group">
                   <span className="input-group-text bg-transparent border-0 text-muted px-4"><FaLock /></span>
                   <input type="password" className="form-control input-pro border-0 py-3 shadow-none fw-bold" placeholder="••••••••" required 
                      value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} />
                </div>
                <small className="text-muted x-small mt-2 d-block px-2 fw-bold">MINIMUM 8 SECURE CHARACTERS REQUIRED</small>
             </div>
          </div>

          <button type="submit" className="btn btn-red-pro w-100 justify-content-center py-4 mb-4 shadow-sm" disabled={loading}>
            {loading ? <div className="spinner-border spinner-border-sm"></div> : <span className="h5 fw-black mb-0"><FaUserPlus className="me-3" /> INITIALIZE ACCOUNT</span>}
          </button>
        </form>

        <p className="text-center text-muted mb-0 small fw-bold">
          System already established? <Link to="/login" className="text-primary fw-black text-decoration-none ms-2">SIGN IN PORTAL</Link>
        </p>
      </div>
    </div>
  );
}
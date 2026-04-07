import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { FaBus, FaEnvelope, FaLock, FaSignInAlt, FaCheckCircle } from 'react-icons/fa';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();     
    setLoading(true);
    setError('');
    try {
      const res = await axios.post(`${API_URL}/auth/login`, formData);
      localStorage.setItem('token', res.data.access_token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      
      const role = res.data.user.role;
      if (role === 'admin') navigate('/admin');
      else if (role === 'agent') navigate('/agent');
      else navigate('/dashboard');
    } catch (err) {
      if (err.response) {
        const msg = err.response.data.detail;
        if (Array.isArray(msg)) {
          setError(msg.map(e => `${e.loc.join('.')}: ${e.msg}`).join(', '));
        } else {
          setError(err.response.status === 401 ? 'Incorrect email or password. Please try again.' : `Server Error: ${msg || 'Access Denied'}`);
        }
      } else if (err.request) {
        setError('Network Error: Unable to reach the server. Please check if the backend is running.');
      } else {
        setError('Login failed: An unexpected error occurred.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center min-vh-100 bg-light">
      <div className="card-premium p-4 p-md-5 w-100 animate-slide-up" style={{ maxWidth: '480px', backgroundColor: 'white', borderRadius: '24px' }}>
        <div className="text-center mb-5">
           <div className="h1 fw-black text-danger mb-2" onClick={() => navigate('/')} style={{cursor: 'pointer'}}><FaBus className="me-2"/> BusPro</div>
           <p className="text-muted small fw-bold">India's Most Trusted Bus Network</p>
        </div>

        {error && <div className="alert border-0 bg-danger bg-opacity-10 text-danger small p-3 mb-4 rounded-3 text-center">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="text-muted fw-bold x-small tracking-widest d-block mb-2">EMAIL ADDRESS</label>
            <div className="input-group">
               <span className="input-group-text bg-transparent border-0 text-muted px-4"><FaEnvelope /></span>
               <input 
                type="email" 
                className="form-control input-pro border-0 py-3 shadow-none fw-bold" 
                placeholder="name@company.com"
                required 
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>

          <div className="mb-5">
            <label className="text-muted fw-bold x-small tracking-widest d-block mb-2">ACCESS PASSWORD</label>
            <div className="input-group">
               <span className="input-group-text bg-transparent border-0 text-muted px-4"><FaLock /></span>
               <input 
                type="password" 
                className="form-control input-pro border-0 py-3 shadow-none fw-bold" 
                placeholder="••••••••"
                required 
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-red-pro w-100 justify-content-center py-3 mb-4 h5 fw-black" disabled={loading}>
            {loading ? <div className="spinner-border spinner-border-sm"></div> : <><FaSignInAlt className="me-3" /> SECURE LOGIN</>}
          </button>
        </form>

        <p className="text-center text-muted mb-0 small">
          Don't have a traveler account? <Link to="/register" className="text-primary fw-bold text-decoration-none">Register here</Link>
        </p>
      </div>
    </div>
  );
}
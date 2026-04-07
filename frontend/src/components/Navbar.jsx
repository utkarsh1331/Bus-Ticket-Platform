import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaBus, FaSignInAlt, FaUserCircle, FaMapMarkedAlt, FaLifeRing } from 'react-icons/fa';

export default function Navbar() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));

  const getDashboardLink = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'agent') return '/agent';
    return '/dashboard';
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-white border-bottom fixed-top py-3 shadow-sm animate-slide-up" style={{backdropFilter: 'blur(10px)', backgroundColor: 'rgba(255,255,255,0.95)'}}>
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2 fw-black text-danger h2 mb-0" style={{letterSpacing: '-1px'}} to="/">
          <FaBus /> BusPro
        </Link>
        
        <button className="navbar-toggler border-0 shadow-none" type="button" data-bs-toggle="collapse" data-bs-target="#navRelay">
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navRelay">
          <ul className="navbar-nav mx-auto gap-4 fw-bold x-small tracking-widest text-muted-pro">
             <li className="nav-item"><Link className="nav-link" to="/">NETWORK MAP</Link></li>
             <li className="nav-item"><Link className="nav-link" to="/">OFFERS</Link></li>
             <li className="nav-item"><Link className="nav-link" to="/">OPERATORS</Link></li>
             <li className="nav-item"><Link className="nav-link d-flex align-items-center gap-2" to="/"><FaLifeRing /> SUPPORT</Link></li>
          </ul>
          
          <div className="d-flex align-items-center gap-3">
             {user ? (
               <Link to={getDashboardLink()} className="btn btn-outline-danger px-4 py-2 fw-black shadow-none small d-flex align-items-center gap-2">
                 <FaUserCircle /> {user.full_name.split(' ')[0].toUpperCase()}
               </Link>
             ) : (
               <>
                 <Link to="/login" className="btn btn-link text-dark-pro fw-black text-decoration-none small">LOGIN</Link>
                 <Link to="/register" className="btn btn-red-pro px-4 py-2 fw-black shadow-none small d-flex align-items-center gap-2">
                   <FaSignInAlt /> REGISTER
                 </Link>
               </>
             )}
          </div>
        </div>
      </div>
    </nav>
  );
}

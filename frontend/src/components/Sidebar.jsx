import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  FaBus, FaUsers, FaCity, FaMapMarkedAlt, 
  FaChartLine, FaEnvelope, FaSignOutAlt, FaCog,
  FaWallet, FaHistory, FaRoute
} from 'react-icons/fa';

export default function Sidebar({ role, activeTab, setActiveTab, onLogout }) {
  const getNavItems = () => {
    switch(role) {
      case 'admin':
        return [
          { id: 'agents', label: 'Operators', icon: <FaUsers /> },
          { id: 'users', label: 'Travellers', icon: <FaUsers /> },
          { id: 'cities', label: 'Cities', icon: <FaCity /> },
          { id: 'routes', label: 'Routes', icon: <FaMapMarkedAlt /> },
          { id: 'routes_intel', label: 'Route Intelligence', icon: <FaRoute /> },
          { id: 'ledger', label: 'Commission', icon: <FaWallet /> },
          { id: 'fleet_history', label: 'Fleet History', icon: <FaHistory /> },
          { id: 'settings', label: 'Settings', icon: <FaCog /> }
        ];
      case 'agent':
        return [
          { id: 'buses', label: 'My Buses', icon: <FaBus /> },
          { id: 'routes', label: 'Routes', icon: <FaMapMarkedAlt /> },
          { id: 'trips', label: 'Schedules', icon: <FaChartLine /> },
          { id: 'earnings', label: 'Earnings', icon: <FaWallet /> },
          { id: 'today_travellers', label: 'Today\'s Travellers', icon: <FaUsers /> },
          { id: 'storage', label: 'Storage Fee', icon: <FaHistory /> },
          { id: 'profile', label: 'My Profile', icon: <FaCog /> },
          { id: 'support', label: 'Support', icon: <FaEnvelope /> }
        ];
      case 'user':
        return [
          { id: 'bookings', label: 'Booking History', icon: <FaHistory /> },
          { id: 'wallet', label: 'Wallet', icon: <FaWallet /> },
          { id: 'profile', label: 'My Profile', icon: <FaCog /> }
        ];
      default:
        return [];
    }
  };

  return (
    <div className="sidebar-container bg-white shadow-sm border-end h-100 d-flex flex-column" style={{ width: '280px', position: 'fixed', left: 0, top: 0, bottom: 0, zIndex: 1000 }}>
      {/* Brand Header */}
      <div className="p-4 border-bottom mb-4">
        <div className="h3 fw-black text-danger mb-0"><FaBus className="me-2"/> BusPro</div>
        <div className="small text-muted fw-bold tracking-widest">{role.toUpperCase()} PORTAL</div>
      </div>

      {/* Nav Items */}
      <div className="px-3 flex-grow-1 overflow-auto">
        <div className="nav flex-column gap-2">
          {getNavItems().map(item => (
            <button 
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`nav-link-pro text-start border-0 py-3 px-4 rounded-4 transition-all d-flex align-items-center gap-3 w-100 ${activeTab === item.id ? 'active' : ''}`}
            >
              <span className="icon-wrapper">{item.icon}</span>
              <span className="fw-bold">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="p-3 border-top mt-auto">
        <button className="btn btn-outline-danger w-100 border-0 fw-bold py-3 text-start px-4 d-flex align-items-center gap-3" onClick={onLogout}>
          <FaSignOutAlt /> LOGOUT
        </button>
      </div>
    </div>
  );
}

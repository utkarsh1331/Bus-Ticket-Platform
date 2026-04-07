import React, { useEffect, useState } from 'react';
import { FaBus, FaTicketAlt, FaHistory, FaUser, FaSignOutAlt } from 'react-icons/fa';

export default function Dashboard() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
      window.location.href = '/login';
      return;
    }

    try {
      setUser(JSON.parse(userData));
    } catch (e) {
      localStorage.clear();
      window.location.href = '/login';
    }
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = '/login';
  };

  if (!user) {
    return (
      <div className="dashboard-container">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  const isAgent = user.role === 'agent';

  return (
    <div className="dashboard-container">
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <FaBus className="nav-icon" />
          <span>BusTicket Pro {isAgent ? '(Agent Panel)' : ''}</span>
        </div>
        <div className="nav-user">
          <FaUser className="user-icon" />
          <div className="user-details">
            <span className="user-name">{user.full_name}</span>
            <span className="user-role">{user.role}</span>
          </div>
          <button onClick={handleLogout} className="logout-btn" title="Logout">
            <FaSignOutAlt />
          </button>
        </div>
      </nav>

      <main className="dashboard-main">
        <div className="welcome-section">
          <h1>Welcome back, {user.full_name.split(' ')[0]}!</h1>
          <p>{isAgent ? 'Manage your buses and bookings below.' : 'Ready to book your next journey?'}</p>
        </div>

        <div className="dashboard-grid">
          {isAgent ? (
            <>
              <div className="dashboard-card agent-card">
                <FaBus className="card-icon" />
                <h3>Manage Buses</h3>
                <p>Add new buses, update schedules and routes</p>
                <button className="card-btn">Manage Fleet</button>
              </div>
              <div className="dashboard-card agent-card">
                <FaTicketAlt className="card-icon" />
                <h3>Booking Requests</h3>
                <p>View and manage ticket bookings for your buses</p>
                <button className="card-btn">View Requests</button>
              </div>
            </>
          ) : (
            <>
              <div className="dashboard-card">
                <FaTicketAlt className="card-icon" />
                <h3>Search Buses</h3>
                <p>Find and book tickets for your next trip</p>
                <button className="card-btn">Search Now</button>
              </div>
              <div className="dashboard-card">
                <FaHistory className="card-icon" />
                <h3>My Trips</h3>
                <p>View your upcoming and past journeys</p>
                <button className="card-btn">View History</button>
              </div>
            </>
          )}

          <div className="dashboard-card">
            <FaUser className="card-icon" />
            <h3>Settings</h3>
            <p>Update your account details and preferences</p>
            <button className="card-btn">Edit Profile</button>
          </div>
        </div>
      </main>
    </div>
  );
}
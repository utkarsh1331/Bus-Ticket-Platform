import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './App.css';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import AgentDashboard from './pages/AgentDashboard';
import UserDashboard from './pages/UserDashboard';
import SeatSelection from './pages/SeatSelection';
import Checkout from './pages/Checkout';
import BusResults from './pages/BusResults';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<UserDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/agent" element={<AgentDashboard />} />
        <Route path="/agent/dashboard" element={<AgentDashboard />} />
        <Route path="/seat-selection" element={<SeatSelection />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/search" element={<BusResults />} />
      </Routes>
    </Router>
  );
}

export default App;
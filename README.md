# BusPro - Enterprise Logistics & Bus Ticket Management Platform

BusPro is a professional, full-stack bus transit management system designed for multi-operator networks. It features a robust FastAPI backend and a high-performance React (Vite) frontend, providing a high-fidelity experience for administrators, operators (agents), and travelers.

## 🚀 Key Features

### 🏛️ Global Command Console (Admin)
- **Fleet & Operator Registry**: Manage multiple bus operators, approve registrations, and recalibrate identities.
* **Network Topology & Logistics**: Define regional station networks, map backbone routes, and inject intermediate stoppage points.
* **Financial Clearinghouse**: Oversee platform-wide revenue. Implements a split-payment model where the admin retains a fixed commission before net settlements are dispersed to operators.
* **Fleet Operations Journal**: Detailed trip-by-trip analytics, passenger manifest lookups, and revenue journals with date/vehicle filtering.

### 🚍 Professional Operator Terminal (Agent)
- **Departure Registry**: Manage specific departures and schedules for today, tomorrow, and future windows.
* **Fleet Management**: Register vehicles with seat capacities and amenities.
* **Passenger Manifests**: Real-time tracking of travelers booked on specific routes.
* **Cargo & Storage Management**: Integrated logistics module to manage supplementary storage and cargo fees.

### 🎒 Traveler Experience (User)
- **Logistics Search Engine**: Precise route searching between cities and intermediate stations with real-time inventory checks.
* **Interactive Seat Selection**: Visual seat maps with availability states.
* **Atomic Logistics Wallet**: Dedicated wallet system for instant bookings with automatic split-payment logic.

## 🛠️ Technical Stack

- **Backend**: FastAPI (Async), SQLAlchemy (SQLite), Pydantic, JWT Authentication.
- **Frontend**: React (Vite), Bootstrap, React Icons, Custom CSS for premium aesthetics.
- **Tools**: ESM, RipGrep diagnostic integration.

## 📁 Repository Structure
```bash
├── backend/              # FastAPI Python Web Services
│   ├── app/              # Core application logic (API, Models, Schemas, Services)
│   ├── seed_startup.py   # Primary database initialization script
│   └── requirements.txt  # Python environment dependencies
├── frontend/             # High-fidelity React Application
│   ├── src/              # Feature-specific modules (Pages, Components, API)
│   └── index.html        # Main entry point
└── README.md             # Project documentation
```

## 🔧 Local Setup

### 1. Backend Setup
1. `cd backend`
2. `python -m venv venv`
3. Activate venv (`source venv/bin/activate` or `venv\Scripts\activate`)
4. `pip install -r requirements.txt`
5. Seed initial data: `python seed_startup.py`
6. Start relay: `uvicorn app.main:app --reload`

### 2. Frontend Setup
1. `cd frontend`
2. `npm install`
3. `npm run dev`

## 🛡️ Git Management Rationale
- Ensure `.env` files are not committed to source control.
- SQLite database (`bus_tickets.db`) is excluded to prevent data relay collisions.
- Dependency lockfiles (`package-lock.json`, `requirements.txt`) are managed locally.

---
*Developed for professional logistics & transit orchestration.*

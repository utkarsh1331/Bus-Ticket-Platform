import React, { useState, useEffect, useCallback } from 'react';
import api from '../api';
import {
  FaRoute, FaMagic, FaPlus, FaMinus,
  FaClock, FaRoad, FaTachometerAlt, FaCheckCircle, FaExchangeAlt,
  FaBus, FaChartLine, FaLightbulb, FaMapMarkerAlt, FaArrowRight,
  FaSatellite, FaSpinner, FaTimes, FaExpand
} from 'react-icons/fa';
import RouteChartViewer from './RouteChartViewer';

const SEGMENT_COLORS = {
  ORIGIN:       { bg: '#ef4444', text: '#fff', label: 'ORIGIN' },
  INTERMEDIATE: { bg: '#3b82f6', text: '#fff', label: 'STOP'   },
  DESTINATION:  { bg: '#10b981', text: '#fff', label: 'DEST'   },
};

/* ─── tiny helpers ─────────────────────────────────────── */
const fmt = (min) => min < 60 ? `${min}m` : `${Math.floor(min/60)}h ${min%60}m`;

export default function RouteIntelligence({ cities }) {
  /* ── form state ── */
  const [form, setForm] = useState({
    origin_id: '', destination_id: '',
    distance_km: '', avg_speed_kmh: 60,
    buffer_per_stop_minutes: 10,
    departure_hour: 6, departure_minute: 0,
  });
  const [intermediateStops, setIntermediateStops] = useState([{ city_id: '' }]);

  /* ── AI suggest state ── */
  const [corridors, setCorridors]     = useState([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestQuery, setSuggestQuery] = useState('');
  const [missingStops, setMissingStops] = useState([]); // stops not yet seeded in DB

  /* ── result / view ── */
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState(null);
  const [allRoutes, setAllRoutes] = useState([]);
  const [routesLoading, setRoutesLoading] = useState(false);
  const [viewingRoute, setViewingRoute]   = useState(null);
  const [activeView, setActiveView] = useState('generator');

  /* ── fetch corridors once ── */
  useEffect(() => {
    api.get('/routes/corridors').then(r => setCorridors(r.data?.corridors || [])).catch(() => {});
  }, []);

  /* ── fetch route library ── */
  const fetchRoutes = useCallback(() => {
    setRoutesLoading(true);
    api.get('/routes/list')
      .then(r => setAllRoutes(r.data?.routes || []))
      .catch(() => setAllRoutes([]))
      .finally(() => setRoutesLoading(false));
  }, []);

  useEffect(() => { fetchRoutes(); }, [result]);

  /* ── intermediate stop helpers ── */
  const addStop    = ()       => setIntermediateStops([...intermediateStops, { city_id: '' }]);
  const removeStop = (i)      => setIntermediateStops(intermediateStops.filter((_, idx) => idx !== i));
  const updateStop = (i, val) => {
    const arr = [...intermediateStops];
    arr[i].city_id = val;
    setIntermediateStops(arr);
  };

  /* ── AI Smart-Suggest: apply corridor ── */
  const applyCorridor = (corridor) => {
    // match origin & destination from seeded cities (case-insensitive)
    const findCity = (name) => cities.find(c => c.name.toLowerCase() === name.toLowerCase());

    const originCity = findCity(corridor.origin);
    const destCity   = findCity(corridor.destination);

    // Map each suggested intermediate stop to a city ID (if seeded)
    const mappedStops = corridor.stops.map(stopName => {
      const city = findCity(stopName);
      return { city_id: city ? String(city.id) : '', name: stopName, found: !!city };
    });

    const notFound = mappedStops.filter(s => !s.found).map(s => s.name);
    setMissingStops(notFound);

    setForm(prev => ({
      ...prev,
      origin_id:             originCity ? String(originCity.id) : prev.origin_id,
      destination_id:        destCity  ? String(destCity.id)  : prev.destination_id,
      distance_km:           corridor.distance_km,
      avg_speed_kmh:         corridor.avg_speed_kmh,
      departure_hour:        corridor.departure_hour,
      departure_minute:      corridor.departure_minute ?? 0,
      buffer_per_stop_minutes: 10,
    }));

    setIntermediateStops(mappedStops.filter(s => s.found).map(s => ({ city_id: s.city_id })));
    setSuggestOpen(false);
    setSuggestQuery('');
  };

  /* ── generate ── */
  const handleGenerate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const payload = {
        ...form,
        origin_id:               parseInt(form.origin_id),
        destination_id:          parseInt(form.destination_id),
        distance_km:             parseFloat(form.distance_km),
        avg_speed_kmh:           parseFloat(form.avg_speed_kmh),
        buffer_per_stop_minutes: parseInt(form.buffer_per_stop_minutes),
        departure_hour:          parseInt(form.departure_hour),
        departure_minute:        parseInt(form.departure_minute),
        intermediate_city_ids:   intermediateStops
          .filter(s => s.city_id)
          .map(s => parseInt(s.city_id)),
      };
      const res = await api.post('/routes/generate-itinerary', payload);
      setResult(res.data);
    } catch (err) {
      alert('Generation failed: ' + (err.response?.data?.detail || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  /* ── filtered corridors for smart suggest panel ── */
  const filteredCorridors = corridors.filter(c =>
    !suggestQuery ||
    c.origin.toLowerCase().includes(suggestQuery.toLowerCase()) ||
    c.destination.toLowerCase().includes(suggestQuery.toLowerCase()) ||
    c.highway.toLowerCase().includes(suggestQuery.toLowerCase())
  );

  /* ═══════════════════════════════════════════════════════ */
  return (
    <div className="animate-slide-up">

      {/* ── Header ── */}
      <div className="d-flex justify-content-between align-items-center mb-5 border-bottom pb-4">
        <div>
          <h3 className="fw-black text-dark-pro mb-1 d-flex align-items-center gap-2">
            <FaSatellite className="text-danger"/> Logistics & Routing Intelligence Engine
          </h3>
          <p className="text-muted small fw-bold mb-0">
            Auto-generate timed itineraries · Sub-segment seat inventory · AI corridor assist
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            onClick={() => setActiveView('generator')}
            className={`btn btn-sm fw-black px-4 rounded-3 ${activeView === 'generator' ? 'btn-dark' : 'btn-light'}`}
          >
            <FaMagic className="me-1"/> Generator
          </button>
          <button
            onClick={() => { setActiveView('library'); fetchRoutes(); }}
            className={`btn btn-sm fw-black px-4 rounded-3 ${activeView === 'library' ? 'btn-danger' : 'btn-light'}`}
          >
            <FaChartLine className="me-1"/> Route Library ({allRoutes.length})
          </button>
        </div>
      </div>

      {/* ══════════════ GENERATOR VIEW ══════════════ */}
      {activeView === 'generator' && (
        <div className="row g-5">

          {/* ── Left: Form ── */}
          <div className="col-lg-5">
            <div className="card-premium p-4 p-md-5 border-0 shadow-sm bg-white h-100">

              {/* AI Smart-Suggest trigger */}
              <div
                className="d-flex align-items-center gap-3 p-3 mb-4 rounded-4 border border-warning bg-warning-subtle cursor-pointer transition-all hover-up"
                style={{ cursor: 'pointer' }}
                onClick={() => setSuggestOpen(true)}
              >
                <div className="text-warning h4 mb-0"><FaLightbulb /></div>
                <div>
                  <div className="fw-black small text-dark">AI Smart-Suggest</div>
                  <div className="x-small text-muted fw-bold">Pick a known highway corridor — fields auto-fill instantly</div>
                </div>
                <FaArrowRight className="ms-auto text-muted"/>
              </div>

              {/* Missing stops alert */}
              {missingStops.length > 0 && (
                <div className="alert border-0 bg-danger-subtle text-danger p-3 rounded-4 mb-4 x-small fw-bold">
                  ⚠ These stops from the corridor are not yet seeded in your DB — please add them under Cities first:<br/>
                  <strong>{missingStops.join(', ')}</strong>
                </div>
              )}

              <h5 className="fw-black text-dark-pro mb-4 uppercase x-small d-flex align-items-center gap-2">
                <FaRoute className="text-danger"/> Configure Route
              </h5>

              <form onSubmit={handleGenerate}>
                {/* Origin */}
                <div className="mb-3">
                  <label className="fw-black x-small text-muted uppercase tracking-widest mb-2 d-block">
                    <FaMapMarkerAlt className="me-1 text-danger"/> Origin City
                  </label>
                  <select
                    className="form-select border-0 bg-light fw-bold"
                    value={form.origin_id}
                    onChange={e => setForm({ ...form, origin_id: e.target.value })}
                    required
                  >
                    <option value="">Select Origin</option>
                    {cities.map(c => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
                  </select>
                </div>

                {/* Intermediate Stops */}
                <div className="mb-3">
                  <label className="fw-black x-small text-muted uppercase tracking-widest mb-2 d-block">
                    Intermediate Stoppages
                  </label>
                  {intermediateStops.map((stop, idx) => (
                    <div key={idx} className="d-flex gap-2 mb-2 align-items-center">
                      <div
                        className="rounded-circle bg-primary d-flex align-items-center justify-content-center fw-black text-white flex-shrink-0"
                        style={{ width: '24px', height: '24px', fontSize: '10px' }}
                      >
                        {idx + 1}
                      </div>
                      <select
                        className="form-select border-0 bg-light fw-bold"
                        value={stop.city_id}
                        onChange={e => updateStop(idx, e.target.value)}
                      >
                        <option value="">Select Stop City</option>
                        {cities
                          .filter(c => c.id !== parseInt(form.origin_id) && c.id !== parseInt(form.destination_id))
                          .map(c => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
                      </select>
                      <button
                        type="button"
                        className="btn btn-sm btn-light border-0 fw-black rounded-3 px-3 flex-shrink-0"
                        onClick={() => removeStop(idx)}
                      >
                        <FaMinus />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary fw-black small rounded-3 mt-1"
                    onClick={addStop}
                  >
                    <FaPlus className="me-1"/> Add Stop
                  </button>
                </div>

                {/* Destination */}
                <div className="mb-3">
                  <label className="fw-black x-small text-muted uppercase tracking-widest mb-2 d-block">
                    <FaMapMarkerAlt className="me-1 text-success"/> Destination City
                  </label>
                  <select
                    className="form-select border-0 bg-light fw-bold"
                    value={form.destination_id}
                    onChange={e => setForm({ ...form, destination_id: e.target.value })}
                    required
                  >
                    <option value="">Select Destination</option>
                    {cities.map(c => <option key={c.id} value={c.id}>{c.name}, {c.state}</option>)}
                  </select>
                </div>

                {/* Distance */}
                <div className="mb-3">
                  <label className="fw-black x-small text-muted uppercase tracking-widest mb-2 d-block">
                    <FaRoad className="me-1"/> Total Distance (km)
                  </label>
                  <input
                    type="number"
                    className="form-control border-0 bg-light fw-bold"
                    placeholder="e.g., 282"
                    value={form.distance_km}
                    onChange={e => setForm({ ...form, distance_km: e.target.value })}
                    required min="1"
                  />
                </div>

                {/* Transit Parameters */}
                <div className="p-3 bg-light rounded-4 mb-4">
                  <h6 className="fw-black x-small text-muted uppercase tracking-widest mb-3">
                    <FaTachometerAlt className="me-1"/> Transit Parameters
                  </h6>
                  <div className="row g-2">
                    {[
                      { label: 'Avg Speed (km/h)', key: 'avg_speed_kmh', min: 20, max: 120 },
                      { label: 'Buffer / Stop (min)', key: 'buffer_per_stop_minutes', min: 0, max: 60 },
                      { label: 'Departure Hour (0-23)', key: 'departure_hour', min: 0, max: 23 },
                      { label: 'Departure Minute', key: 'departure_minute', min: 0, max: 59 },
                    ].map(({ label, key, min, max }) => (
                      <div className="col-6" key={key}>
                        <label className="fw-black x-small text-muted mb-1 d-block">{label}</label>
                        <input
                          type="number"
                          className="form-control border-0 bg-white fw-bold"
                          value={form[key]}
                          onChange={e => setForm({ ...form, [key]: e.target.value })}
                          min={min} max={max}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-danger w-100 py-3 fw-black uppercase tracking-widest shadow-sm"
                  disabled={loading}
                >
                  {loading
                    ? <><div className="spinner-border spinner-border-sm me-2"/>COMPUTING ITINERARY...</>
                    : <><FaMagic className="me-2"/>GENERATE ROUTE ITINERARY</>}
                </button>
              </form>
            </div>
          </div>

          {/* ── Right: Result ── */}
          <div className="col-lg-7">
            {!result ? (
              <div className="card-premium p-5 border-0 shadow-sm bg-light text-center h-100 d-flex flex-column justify-content-center align-items-center" style={{ minHeight: '500px' }}>
                <div className="mb-4" style={{ opacity: 0.15 }}>
                  <FaRoute style={{ fontSize: '80px', color: '#6b7280' }}/>
                </div>
                <h5 className="fw-black text-muted">Awaiting Intelligence Input</h5>
                <p className="text-muted small fw-bold mb-4">
                  Configure your route or use AI Smart-Suggest to auto-fill a highway corridor, then hit Generate.
                </p>
                <div className="d-flex flex-wrap gap-3 justify-content-center">
                  {corridors.slice(0, 4).map(c => (
                    <span
                      key={c.id}
                      className="badge bg-white border text-dark fw-bold small px-3 py-2 cursor-pointer transition-all hover-up"
                      style={{ borderRadius: '20px', cursor: 'pointer', boxShadow: '0 2px 8px rgba(0,0,0,.06)' }}
                      onClick={() => applyCorridor(c)}
                    >
                      {c.origin} → {c.destination}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="card-premium p-4 p-md-5 border-0 shadow-sm bg-white">

                {/* Success banner */}
                <div className="alert border-0 bg-success-subtle text-success p-4 rounded-4 mb-4 d-flex align-items-center gap-3">
                  <FaCheckCircle className="h3 mb-0"/>
                  <div>
                    <div className="fw-black">Route #{result.route_id} Committed to DB!</div>
                    <div className="small fw-bold">
                      {result.total_stops} stops · {result.total_sub_segments} bookable sub-segments · Seat inventory distributed
                    </div>
                  </div>
                </div>

                {/* Meta KPIs */}
                <div className="row g-3 mb-4">
                  {[
                    { v: `${result.total_distance_km} km`, l: 'Total Distance', c: 'text-danger' },
                    { v: `${result.estimated_duration_hours}h`, l: 'Est. Duration', c: 'text-dark' },
                    { v: result.avg_speed_kmh + ' km/h', l: 'Avg Speed', c: 'text-primary' },
                    { v: result.total_sub_segments, l: 'Bookable Segs', c: 'text-success' },
                  ].map(({ v, l, c }) => (
                    <div className="col-6 col-md-3" key={l}>
                      <div className="bg-light p-3 rounded-4 text-center">
                        <div className={`fw-black h6 mb-0 ${c}`}>{v}</div>
                        <div className="x-small text-muted fw-black uppercase tracking-widest mt-1">{l}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Timeline */}
                <h6 className="fw-black x-small text-muted uppercase tracking-widest mb-3">
                  <FaClock className="me-1"/> Full Route Timeline
                </h6>
                <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
                  {result.stops?.map((stop, idx) => {
                    const col = SEGMENT_COLORS[stop.segment_type] || SEGMENT_COLORS.INTERMEDIATE;
                    const isLast = idx === result.stops.length - 1;
                    return (
                      <div key={idx} className="d-flex gap-3" style={{ position: 'relative' }}>
                        <div className="d-flex flex-column align-items-center" style={{ minWidth: '32px' }}>
                          <div
                            className="d-flex align-items-center justify-content-center fw-black rounded-circle shadow-sm"
                            style={{ width: '32px', height: '32px', background: col.bg, color: col.text, fontSize: '11px', flexShrink: 0, zIndex: 2 }}
                          >
                            {idx + 1}
                          </div>
                          {!isLast && <div style={{ width: '2px', flexGrow: 1, background: '#e5e7eb', minHeight: '36px' }}/>}
                        </div>
                        <div className="pb-4 flex-grow-1">
                          <div className="d-flex justify-content-between align-items-start">
                            <div>
                              <div className="fw-black text-dark">{stop.city_name}</div>
                              <div className="x-small text-muted fw-bold">{stop.state}</div>
                            </div>
                            <div className="text-end">
                              <span className="badge x-small fw-black px-2 me-2 rounded-pill" style={{ background: col.bg, color: col.text }}>{col.label}</span>
                              <div className="small fw-black text-danger mt-1">
                                <FaClock className="me-1" style={{ fontSize: '10px' }}/>
                                {stop.arrival_time}
                                {stop.departure_time && stop.segment_type !== 'DESTINATION' && ` → ${stop.departure_time}`}
                              </div>
                              <div className="x-small text-muted">{stop.distance_from_origin_km} km from origin</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Sub-segments preview */}
                <div className="mt-4 pt-4 border-top">
                  <h6 className="fw-black x-small text-muted uppercase tracking-widest mb-3">
                    <FaExchangeAlt className="me-1"/> {result.total_sub_segments} Bookable Sub-Segments
                  </h6>
                  <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                    {result.sub_segments?.slice(0, 12).map((seg, idx) => (
                      <div key={idx} className="d-flex justify-content-between align-items-center px-3 py-2 mb-1 bg-light rounded-3">
                        <span className="small fw-black text-dark">{seg.segment_label}</span>
                        <span className="x-small text-muted fw-bold">
                          {seg.distance_km} km · {fmt(seg.duration_minutes)}
                          {seg.departure_time && <> · {seg.departure_time} → {seg.arrival_time}</>}
                        </span>
                      </div>
                    ))}
                    {result.total_sub_segments > 12 && (
                      <div className="text-center py-2 x-small text-muted fw-bold">
                        +{result.total_sub_segments - 12} more segments
                      </div>
                    )}
                  </div>
                </div>

                <button
                  className="btn btn-light border fw-black small w-100 mt-4 py-3"
                  onClick={() => { setActiveView('library'); fetchRoutes(); }}
                >
                  <FaChartLine className="me-2 text-danger"/> VIEW IN ROUTE LIBRARY
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════ ROUTE LIBRARY VIEW ══════════════ */}
      {activeView === 'library' && (
        <div>
          {viewingRoute ? (
            <div className="card-premium p-4 p-md-5 border-0 shadow-sm bg-white">
              <RouteChartViewer routeId={viewingRoute} onClose={() => setViewingRoute(null)} />
            </div>
          ) : (
            <div>
              {routesLoading ? (
                <div className="text-center py-5">
                  <FaSpinner className="text-danger mb-3" style={{ fontSize: '2rem', animation: 'spin 1s linear infinite' }}/>
                  <p className="text-muted fw-black x-small uppercase tracking-widest">Loading route library...</p>
                </div>
              ) : (
                <>
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <p className="small fw-bold text-muted mb-0">
                      {allRoutes.length} route{allRoutes.length !== 1 ? 's' : ''} in the network. Click to view full timeline & segments.
                    </p>
                    <button className="btn btn-sm btn-outline-danger fw-black rounded-3" onClick={fetchRoutes}>
                      Refresh
                    </button>
                  </div>
                  {allRoutes.length === 0 ? (
                    <div className="text-center py-5 text-muted fw-bold x-small uppercase tracking-widest">
                      No routes generated yet. Use the Generator tab.
                    </div>
                  ) : (
                    <div className="row g-4">
                      {allRoutes.map(r => (
                        <div className="col-md-4 col-lg-3" key={r.route_id}>
                          <div
                            className="card-premium p-4 border-0 shadow-sm bg-white hover-up transition-all h-100 d-flex flex-column"
                            style={{ borderRadius: '20px', cursor: 'pointer' }}
                            onClick={() => setViewingRoute(r.route_id)}
                          >
                            <div className="d-flex justify-content-between align-items-start mb-3">
                              <span className="badge-pro bg-danger text-white x-small fw-black">ROUTE #{r.route_id}</span>
                              <FaExpand className="text-muted small"/>
                            </div>
                            <div className="fw-black text-dark h6 mb-1">
                              {r.origin} → {r.destination}
                            </div>
                            <div className="x-small text-muted fw-bold mb-3">
                              <FaRoad className="me-1"/>{r.distance_km} km
                              · <FaBus className="me-1 ms-2"/>{r.total_stops} stops
                            </div>
                            {r.intermediate_stops?.length > 0 && (
                              <div className="d-flex flex-wrap gap-1 mt-auto">
                                {r.intermediate_stops.slice(0, 3).map(s => (
                                  <span key={s} className="badge bg-light text-dark border x-small fw-bold">{s}</span>
                                ))}
                                {r.intermediate_stops.length > 3 && (
                                  <span className="badge bg-light text-muted border x-small">+{r.intermediate_stops.length - 3}</span>
                                )}
                              </div>
                            )}
                            <div className="mt-3 pt-3 border-top d-flex justify-content-between align-items-center">
                              <span className="x-small fw-black text-success">{r.bookable_segments} bookable segs</span>
                              <FaArrowRight className="text-muted small"/>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* ══════════════ AI SMART-SUGGEST MODAL ══════════════ */}
      {suggestOpen && (
        <div
          className="modal show d-block"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(10px)', zIndex: 3000 }}
          onClick={() => setSuggestOpen(false)}
        >
          <div
            className="modal-dialog modal-lg modal-dialog-centered"
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-content border-0" style={{ borderRadius: '28px', overflow: 'hidden' }}>
              {/* Modal Header */}
              <div className="p-4 d-flex justify-content-between align-items-center border-bottom">
                <div>
                  <h5 className="fw-black mb-0 d-flex align-items-center gap-2">
                    <FaLightbulb className="text-warning"/> AI Smart-Suggest — Indian Highway Corridors
                  </h5>
                  <p className="text-muted small fw-bold mb-0 mt-1">
                    Select a pre-mapped corridor to auto-fill the generator form instantly.
                  </p>
                </div>
                <button className="btn btn-light border-0 fw-black rounded-circle p-2" onClick={() => setSuggestOpen(false)}>
                  <FaTimes/>
                </button>
              </div>

              {/* Search */}
              <div className="p-4 border-bottom bg-light">
                <input
                  type="text"
                  className="form-control border-0 fw-bold"
                  placeholder="Search by city name or highway..."
                  value={suggestQuery}
                  onChange={e => setSuggestQuery(e.target.value)}
                  autoFocus
                />
              </div>

              {/* Corridor list */}
              <div style={{ maxHeight: '440px', overflowY: 'auto' }} className="p-4">
                <div className="row g-3">
                  {filteredCorridors.map(c => (
                    <div className="col-md-6" key={c.id}>
                      <div
                        className="p-4 border rounded-4 cursor-pointer transition-all hover-up bg-white"
                        style={{ cursor: 'pointer' }}
                        onClick={() => applyCorridor(c)}
                      >
                        <div className="d-flex justify-content-between align-items-start mb-2">
                          <span className="badge bg-danger-subtle text-danger fw-bold x-small">{c.highway}</span>
                          <span className="x-small text-muted fw-bold">{c.distance_km} km</span>
                        </div>
                        <div className="fw-black text-dark mb-1">
                          {c.origin} <FaArrowRight className="mx-1 text-muted" style={{ fontSize: '11px' }}/> {c.destination}
                        </div>
                        <div className="x-small text-muted fw-bold mb-2">
                          {c.avg_speed_kmh} km/h · Departs {String(c.departure_hour).padStart(2,'0')}:{String(c.departure_minute ?? 0).padStart(2,'0')}
                        </div>
                        <div className="d-flex flex-wrap gap-1">
                          {c.stops.map(s => (
                            <span key={s} className="badge bg-light border text-dark x-small fw-bold">{s}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredCorridors.length === 0 && (
                    <div className="col-12 text-center py-4 text-muted fw-bold x-small uppercase tracking-widest">
                      No corridors match your search.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

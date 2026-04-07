import React, { useState, useEffect } from 'react';
import api from '../api';
import {
  FaRoute, FaBus, FaClock, FaRoad, FaArrowRight,
  FaExchangeAlt, FaMapMarkerAlt, FaTimes
} from 'react-icons/fa';

const SEGMENT_COLORS = {
  ORIGIN:       { bg: '#ef4444', text: 'white', label: 'ORIGIN' },
  INTERMEDIATE: { bg: '#3b82f6', text: 'white', label: 'STOP'   },
  DESTINATION:  { bg: '#10b981', text: 'white', label: 'DEST'   },
};

const fmt = (min) => {
  if (!min && min !== 0) return '—';
  return min < 60 ? `${min}m` : `${Math.floor(min / 60)}h ${min % 60}m`;
};

export default function RouteChartViewer({ routeId, compact = false, onClose }) {
  const [chart, setChart]             = useState(null);
  const [loading, setLoading]         = useState(true);
  const [activeSegment, setActiveSegment] = useState(null);
  const [view, setView]               = useState('timeline');

  useEffect(() => {
    if (!routeId) return;
    setLoading(true);
    api.get(`/routes/chart/${routeId}`)
      .then(res => setChart(res.data))
      .catch(() => setChart(null))
      .finally(() => setLoading(false));
  }, [routeId]);

  if (loading) return (
    <div className="text-center py-5">
      <div className="spinner-border text-danger mb-3"/>
      <p className="fw-black x-small text-muted uppercase tracking-widest">LOADING ROUTE INTELLIGENCE...</p>
    </div>
  );

  if (!chart) return (
    <div className="text-center py-5 text-muted fw-bold">Route chart not available.</div>
  );

  return (
    <div className={`route-chart-viewer ${compact ? 'compact' : ''}`}>

      {/* ── Header ── */}
      <div className="d-flex justify-content-between align-items-start mb-4">
        <div>
          <h4 className="fw-black text-dark-pro mb-1 d-flex align-items-center gap-2">
            <FaRoute className="text-danger"/>
            {chart.origin} → {chart.destination}
          </h4>
          <div className="d-flex flex-wrap gap-4 fw-bold small text-muted">
            <span><FaRoad className="me-1"/>{chart.total_distance_km} km</span>
            <span><FaBus className="me-1"/>{chart.total_stops ?? chart.stops?.length} stops</span>
            {chart.estimated_duration_hours && (
              <span><FaClock className="me-1"/>{chart.estimated_duration_hours}h est.</span>
            )}
            {chart.total_sub_segments && (
              <span><FaExchangeAlt className="me-1"/>{chart.total_sub_segments} bookable segs</span>
            )}
          </div>
        </div>
        {onClose && (
          <button className="btn btn-sm btn-light border-0 fw-black rounded-3 px-3 py-2" onClick={onClose}>
            <FaTimes/>
          </button>
        )}
      </div>

      {/* ── View Toggle ── */}
      <div className="d-flex gap-2 mb-4">
        <button
          className={`btn btn-sm fw-black px-3 rounded-3 ${view === 'timeline' ? 'btn-dark' : 'btn-light'}`}
          onClick={() => setView('timeline')}
        >
          <FaClock className="me-1"/> Timeline
        </button>
        <button
          className={`btn btn-sm fw-black px-3 rounded-3 ${view === 'segments' ? 'btn-danger' : 'btn-light'}`}
          onClick={() => setView('segments')}
        >
          <FaExchangeAlt className="me-1"/> Sub-Segments ({chart.sub_segments?.length ?? 0})
        </button>
      </div>

      {/* ══════════ TIMELINE VIEW ══════════ */}
      {view === 'timeline' && (
        <div className="route-timeline" style={{ maxHeight: compact ? '300px' : 'none', overflowY: compact ? 'auto' : 'visible' }}>
          {chart.stops?.map((stop, idx) => {
            const col    = SEGMENT_COLORS[stop.segment_type] || SEGMENT_COLORS.INTERMEDIATE;
            const isLast = idx === chart.stops.length - 1;
            return (
              <div key={idx} className="d-flex gap-3 mb-0" style={{ position: 'relative' }}>

                {/* Dot + vertical connector */}
                <div className="d-flex flex-column align-items-center" style={{ minWidth: '36px' }}>
                  <div
                    className="d-flex align-items-center justify-content-center fw-black rounded-circle shadow-sm"
                    style={{
                      width: '36px', height: '36px',
                      background: col.bg, color: col.text,
                      fontSize: '12px', zIndex: 2, flexShrink: 0,
                    }}
                  >
                    {idx + 1}
                  </div>
                  {!isLast && <div style={{ width: '2px', flexGrow: 1, background: '#e5e7eb', minHeight: '36px' }}/>}
                </div>

                {/* Stop details */}
                <div className={`pb-4 flex-grow-1 ${isLast ? 'pb-0' : ''}`}>
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="fw-black text-dark h6 mb-0">{stop.city_name}</div>
                      <div className="x-small fw-bold text-muted uppercase tracking-widest">{stop.state}</div>
                    </div>
                    <div className="text-end">
                      <span
                        className="badge x-small fw-black rounded-pill px-2 mb-1"
                        style={{ background: col.bg, color: col.text }}
                      >
                        {col.label}
                      </span>
                      {stop.arrival_time && (
                        <div className="small fw-black text-danger d-block">
                          <FaClock className="me-1" style={{ fontSize: '10px' }}/>
                          {stop.arrival_time}
                          {stop.departure_time && stop.segment_type !== 'DESTINATION' && (
                            <span className="text-muted fw-bold"> → {stop.departure_time}</span>
                          )}
                        </div>
                      )}
                      {!stop.arrival_time && stop.time_offset_minutes != null && (
                        <div className="small fw-black text-danger d-block">
                          +{fmt(stop.time_offset_minutes)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Distance + time offset pill */}
                  <div className="mt-1 d-flex flex-wrap gap-3 x-small fw-bold text-muted">
                    {stop.distance_from_origin_km > 0 && (
                      <span><FaRoad className="me-1"/>{stop.distance_from_origin_km} km from origin</span>
                    )}
                    {stop.time_offset_minutes != null && stop.time_offset_minutes > 0 && (
                      <span><FaClock className="me-1"/>+{fmt(stop.time_offset_minutes)} from departure</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ══════════ SUB-SEGMENTS VIEW ══════════ */}
      {view === 'segments' && (
        <div>
          <p className="small fw-bold text-muted mb-3">
            Every pair of stops is a bookable segment. Users searching any partial journey will find inventory on this bus.
          </p>
          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {chart.sub_segments?.map((seg, idx) => {
              const isActive = activeSegment === idx;
              // normalise field names — generator uses from_city/to_city, chart uses from/to
              const fromCity = seg.from_city || seg.from || '—';
              const toCity   = seg.to_city   || seg.to   || '—';
              return (
                <div
                  key={idx}
                  className={`d-flex align-items-center justify-content-between p-3 mb-2 rounded-4 border transition-all ${isActive ? 'bg-danger text-white border-danger' : 'bg-light border-light'}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setActiveSegment(isActive ? null : idx)}
                >
                  <div className="fw-black small d-flex align-items-center gap-2">
                    <FaMapMarkerAlt className={isActive ? 'text-white' : 'text-danger'} style={{ fontSize: '11px' }}/>
                    <span className={isActive ? 'text-white' : 'text-dark'}>{fromCity}</span>
                    <FaArrowRight className="opacity-50" style={{ fontSize: '10px' }}/>
                    <span className={isActive ? 'text-white' : 'text-dark'}>{toCity}</span>
                  </div>
                  <div className={`x-small fw-black d-flex flex-column align-items-end ${isActive ? 'text-white' : 'text-muted'}`}>
                    <span>{seg.distance_km} km</span>
                    {seg.duration_minutes != null && <span>{fmt(seg.duration_minutes)}</span>}
                    {seg.departure_time && (
                      <span className="opacity-75">{seg.departure_time} → {seg.arrival_time}</span>
                    )}
                  </div>
                </div>
              );
            })}
            {(!chart.sub_segments || chart.sub_segments.length === 0) && (
              <div className="text-center py-4 text-muted fw-bold x-small uppercase tracking-widest">
                No sub-segment data available for this route.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { createEvent } from '../services/firebase';
import type { AppEvent } from '../types';
import { format } from 'date-fns';

interface Props {
  teamId: string;
  events: AppEvent[];
  activeEvent: AppEvent;
  onSetActive: (e: AppEvent) => void;
  onEventsChange: (events: AppEvent[]) => void;
}

export default function EventsPage({ teamId, events, activeEvent, onSetActive, onEventsChange }: Props) {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!name.trim()) { setError('Event name is required.'); return; }
    setLoading(true); setError('');
    try {
      const sd = startDate ? new Date(startDate) : new Date();
      const ed = endDate ? new Date(endDate) : new Date(sd.getTime() + 2 * 86400000);
      const id = await createEvent(teamId, { name: name.trim(), city: city.trim() || 'India', start_date: sd, end_date: ed });
      const newEvt: AppEvent = { id, team_id: teamId, name: name.trim(), city: city.trim() || 'India', start_date: sd, end_date: ed };
      onEventsChange([newEvt, ...events]);
      setShowCreate(false); setName(''); setCity(''); setStartDate(''); setEndDate('');
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h2>Events</h2>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>{events.length} event{events.length !== 1 ? 's' : ''} in your team</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(!showCreate)}>
          {showCreate ? 'Cancel' : '+ New Event'}
        </button>
      </div>

      {showCreate && (
        <div className="card" style={{ padding: 24, marginBottom: 24 }}>
          <h3 style={{ fontWeight: 700, marginBottom: 20 }}>Create New Event</h3>
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Event Name *</label>
              <input className="form-input" value={name} onChange={e => setName(e.target.value)} placeholder="BharatTech Expo 2026" autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">City</label>
              <input className="form-input" value={city} onChange={e => setCity(e.target.value)} placeholder="Mumbai" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input className="form-input" type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">End Date</label>
              <input className="form-input" type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={loading}>
              {loading ? 'Creating…' : 'Create Event'}
            </button>
          </div>
        </div>
      )}

      {events.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📅</div>
          <h3>No events yet</h3>
          <p>Create your first event to start capturing leads.</p>
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>+ Create Event</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {events.map(ev => (
            <div key={ev.id} className="card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontWeight: 700, fontSize: 16 }}>{ev.name}</span>
                  {activeEvent.id === ev.id && (
                    <span style={{ background: 'var(--primary)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6 }}>
                      Active
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
                  📍 {ev.city}
                  {ev.start_date && ` · ${format(ev.start_date, 'dd MMM yyyy')}`}
                  {ev.end_date && ` – ${format(ev.end_date, 'dd MMM yyyy')}`}
                </div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4, fontFamily: 'monospace' }}>
                  ID: {ev.id}
                </div>
              </div>
              {activeEvent.id !== ev.id && (
                <button className="btn btn-outline btn-sm" onClick={() => onSetActive(ev)}>
                  Set Active
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

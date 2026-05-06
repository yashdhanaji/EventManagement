import { useState } from 'react';
import type { User } from 'firebase/auth';
import { createTeam, joinTeam, createEvent, getTeamEvents } from '../services/firebase';
import type { AppEvent } from '../types';

interface Props {
  user: User;
  onDone: (teamId: string, event: AppEvent) => void;
}

export default function SetupPage({ user, onDone }: Props) {
  const [step, setStep] = useState<'team' | 'event'>('team');
  const [teamId, setTeamId] = useState('');
  const [teamMode, setTeamMode] = useState<'create' | 'join'>('create');
  const [teamName, setTeamName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [events, setEvents] = useState<AppEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<AppEvent | null>(null);
  const [showCreateEvent, setShowCreateEvent] = useState(false);
  const [eventName, setEventName] = useState('');
  const [eventCity, setEventCity] = useState('');

  const handleTeam = async () => {
    setError(''); setLoading(true);
    try {
      let tid = '';
      if (teamMode === 'create') {
        if (!teamName.trim()) { setError('Enter a team name.'); return; }
        tid = await createTeam(user.uid, teamName.trim());
      } else {
        if (!joinCode.trim()) { setError('Enter a team ID.'); return; }
        const ok = await joinTeam(user.uid, joinCode.trim());
        if (!ok) { setError('Team not found. Double-check the ID.'); return; }
        tid = joinCode.trim();
      }
      setTeamId(tid);
      const evts = await getTeamEvents(tid);
      setEvents(evts);
      setStep('event');
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async () => {
    if (!eventName.trim()) { setError('Enter an event name.'); return; }
    setLoading(true); setError('');
    try {
      const now = new Date();
      const end = new Date(now.getTime() + 2 * 86400000);
      const id = await createEvent(teamId, { name: eventName.trim(), city: eventCity.trim() || 'India', start_date: now, end_date: end });
      const newEvt: AppEvent = { id, team_id: teamId, name: eventName.trim(), city: eventCity.trim() || 'India', start_date: now, end_date: end };
      setEvents(prev => [newEvt, ...prev]);
      setSelectedEvent(newEvt);
      setShowCreateEvent(false);
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="setup-page">
      <div className="setup-card">
        <div className="setup-steps">
          <div className={`setup-step ${step === 'team' || step === 'event' ? 'done' : ''}`} />
          <div className={`setup-step ${step === 'event' ? 'done' : ''}`} />
        </div>

        {step === 'team' ? (
          <>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>Set Up Your Team</h2>
            <p style={{ color: 'var(--muted)', marginBottom: 24, fontSize: 13 }}>Create a new team or join an existing one.</p>

            {error && <div className="alert alert-error">{error}</div>}

            <div style={{ display: 'flex', gap: 0, marginBottom: 20, borderRadius: 'var(--radius)', overflow: 'hidden', border: '1.5px solid var(--border)' }}>
              {(['create', 'join'] as const).map(m => (
                <button key={m} onClick={() => setTeamMode(m)}
                  style={{ flex: 1, padding: '10px', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: 13,
                    background: teamMode === m ? 'var(--primary)' : 'var(--input-bg)',
                    color: teamMode === m ? '#fff' : 'var(--muted)', fontFamily: 'inherit' }}>
                  {m === 'create' ? 'Create Team' : 'Join Team'}
                </button>
              ))}
            </div>

            {teamMode === 'create' ? (
              <div className="form-group">
                <label className="form-label">Team Name</label>
                <input className="form-input" value={teamName} onChange={e => setTeamName(e.target.value)} placeholder="Acme Sales Team" autoFocus />
              </div>
            ) : (
              <div className="form-group">
                <label className="form-label">Team ID</label>
                <input className="form-input" value={joinCode} onChange={e => setJoinCode(e.target.value)} placeholder="Paste Team ID from admin" autoFocus />
                <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>Ask your admin for the Team ID from Settings.</p>
              </div>
            )}

            <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}
              onClick={handleTeam} disabled={loading}>
              {loading ? 'Please wait…' : teamMode === 'create' ? 'Create Team →' : 'Join Team →'}
            </button>
          </>
        ) : (
          <>
            <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 6 }}>Select Active Event</h2>
            <p style={{ color: 'var(--muted)', marginBottom: 24, fontSize: 13 }}>Choose the event to assign leads to.</p>

            {error && <div className="alert alert-error">{error}</div>}

            {events.length === 0 && !showCreateEvent && (
              <p style={{ color: 'var(--muted)', textAlign: 'center', padding: '20px 0', fontSize: 13 }}>No events yet. Create your first one below.</p>
            )}

            {events.map(ev => (
              <div key={ev.id} onClick={() => setSelectedEvent(ev)}
                style={{ border: `1.5px solid ${selectedEvent?.id === ev.id ? 'var(--primary)' : 'var(--border)'}`,
                  borderRadius: 'var(--radius)', padding: '14px 16px', marginBottom: 10, cursor: 'pointer',
                  background: selectedEvent?.id === ev.id ? 'var(--primary-light)' : 'var(--card)' }}>
                <div style={{ fontWeight: 700, color: selectedEvent?.id === ev.id ? 'var(--primary)' : 'var(--text)' }}>{ev.name}</div>
                <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>📍 {ev.city}</div>
              </div>
            ))}

            {showCreateEvent ? (
              <div style={{ background: 'var(--bg)', borderRadius: 'var(--radius)', padding: 16, marginTop: 8 }}>
                <div className="form-group">
                  <label className="form-label">Event Name *</label>
                  <input className="form-input" value={eventName} onChange={e => setEventName(e.target.value)} placeholder="BharatTech Expo 2026" autoFocus />
                </div>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input className="form-input" value={eventCity} onChange={e => setEventCity(e.target.value)} placeholder="Mumbai" />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="btn btn-outline" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setShowCreateEvent(false)}>Cancel</button>
                  <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={handleCreateEvent} disabled={loading}>
                    {loading ? '…' : 'Create'}
                  </button>
                </div>
              </div>
            ) : (
              <button className="btn btn-outline" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
                onClick={() => setShowCreateEvent(true)}>+ Create New Event</button>
            )}

            {selectedEvent && (
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 20 }}
                onClick={() => onDone(teamId, selectedEvent)}>
                Continue to Dashboard →
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { watchAuth, signOut, getTeam, getTeamEvents } from './services/firebase';
import type { Team, AppEvent } from './types';

import LoginPage from './pages/LoginPage';
import SetupPage from './pages/SetupPage';
import DashboardPage from './pages/DashboardPage';
import LeadsPage from './pages/LeadsPage';
import EventsPage from './pages/EventsPage';
import SettingsPage from './pages/SettingsPage';

type Page = 'dashboard' | 'leads' | 'events' | 'settings';

const NAV: { id: Page; icon: string; label: string }[] = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard' },
  { id: 'leads', icon: '📋', label: 'Leads' },
  { id: 'events', icon: '📅', label: 'Events' },
  { id: 'settings', icon: '⚙️', label: 'Settings' },
];

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [teamId, setTeamId] = useState<string | null>(() => localStorage.getItem('teamId'));
  const [activeEvent, setActiveEvent] = useState<AppEvent | null>(() => {
    const s = localStorage.getItem('activeEvent');
    return s ? JSON.parse(s) : null;
  });
  const [team, setTeam] = useState<Team | null>(null);
  const [events, setEvents] = useState<AppEvent[]>([]);
  const [page, setPage] = useState<Page>('dashboard');

  useEffect(() => {
    const unsub = watchAuth(u => setUser(u));
    return unsub;
  }, []);

  useEffect(() => {
    if (!teamId || !user) return;
    getTeam(teamId).then(t => setTeam(t));
    getTeamEvents(teamId).then(evts => setEvents(evts));
  }, [teamId, user]);

  const handleSetupDone = (tid: string, evt: AppEvent) => {
    localStorage.setItem('teamId', tid);
    localStorage.setItem('activeEvent', JSON.stringify(evt));
    setTeamId(tid);
    setActiveEvent(evt);
  };

  const handleSetActiveEvent = (evt: AppEvent) => {
    localStorage.setItem('activeEvent', JSON.stringify(evt));
    setActiveEvent(evt);
  };

  if (user === undefined) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--primary)' }}>LeadCapture</div>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  if (!teamId || !activeEvent) {
    return <SetupPage user={user} onDone={handleSetupDone} />;
  }

  const userName = user.displayName ?? user.email ?? 'Rep';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>LeadCapture</h1>
          <p>Web Dashboard</p>
        </div>

        <nav className="sidebar-nav">
          {NAV.map(item => (
            <button
              key={item.id}
              className={`nav-item ${page === item.id ? 'active' : ''}`}
              onClick={() => setPage(item.id)}
            >
              <span className="icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: .4, marginBottom: 6 }}>Active Event</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>{activeEvent.name}</div>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>📍 {activeEvent.city}</div>
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 6, padding: '4px 0', fontSize: 11 }}
            onClick={() => setPage('events')}>Change event →</button>
        </div>

        <div className="sidebar-footer">
          <div className="user-email">{user.email}</div>
          <button className="signout-btn" onClick={() => signOut()}>Sign Out</button>
        </div>
      </aside>

      <main className="main-content">
        {page === 'dashboard' && <DashboardPage teamId={teamId} activeEvent={activeEvent} />}
        {page === 'leads' && (
          <LeadsPage teamId={teamId} activeEvent={activeEvent} userName={userName} userId={user.uid} />
        )}
        {page === 'events' && (
          <EventsPage
            teamId={teamId}
            events={events}
            activeEvent={activeEvent}
            onSetActive={handleSetActiveEvent}
            onEventsChange={setEvents}
          />
        )}
        {page === 'settings' && <SettingsPage user={user} team={team} />}
      </main>
    </div>
  );
}

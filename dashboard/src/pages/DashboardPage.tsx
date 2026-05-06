import { useEffect, useState } from 'react';
import { watchLeads } from '../services/firebase';
import type { Lead, AppEvent } from '../types';
import { format } from 'date-fns';

interface Props {
  teamId: string;
  activeEvent: AppEvent;
}

interface Stats {
  total: number;
  today: number;
  qualified: number;
  hot: number;
  warm: number;
  cold: number;
  byRep: Record<string, { name: string; count: number }>;
  bySource: Record<string, number>;
}

function computeStats(leads: Lead[], eventId: string): Stats {
  const filtered = leads.filter(l => l.event_id === eventId);
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const stats: Stats = { total: 0, today: 0, qualified: 0, hot: 0, warm: 0, cold: 0, byRep: {}, bySource: {} };

  for (const lead of filtered) {
    stats.total++;
    if (lead.created_at && lead.created_at >= todayStart) stats.today++;
    if (Object.keys(lead.qualification).length > 0) stats.qualified++;
    if (lead.tags.includes('Hot')) stats.hot++;
    if (lead.tags.includes('Warm')) stats.warm++;
    if (lead.tags.includes('Cold')) stats.cold++;
    if (!stats.byRep[lead.rep_id]) stats.byRep[lead.rep_id] = { name: lead.rep_name, count: 0 };
    stats.byRep[lead.rep_id].count++;
    stats.bySource[lead.source_type] = (stats.bySource[lead.source_type] ?? 0) + 1;
  }
  return stats;
}

const SOURCE_LABELS: Record<string, string> = {
  badge_scan: '🔍 Badge Scan', card_scan: '📇 Card Scan', manual: '✏️ Manual', web: '🌐 Web',
};

export default function DashboardPage({ teamId, activeEvent }: Props) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsub = watchLeads(teamId, (data, err) => {
      if (err) setError(err);
      setLeads(data);
      setLoading(false);
    });
    return unsub;
  }, [teamId]);

  const stats = computeStats(leads, activeEvent.id);
  const repList = Object.values(stats.byRep).sort((a, b) => b.count - a.count);
  const maxRep = repList[0]?.count || 1;

  const recentLeads = leads.filter(l => l.event_id === activeEvent.id).slice(0, 5);

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h2>Dashboard</h2>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
            📍 {activeEvent.name} · {activeEvent.city}
            {activeEvent.start_date && ` · ${format(activeEvent.start_date, 'dd MMM yyyy')}`}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981', display: 'inline-block' }} />
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>Live</span>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          ⚠️ Failed to load leads: {error}
        </div>
      )}

      {loading ? (
        <div style={{ color: 'var(--muted)', padding: 40, textAlign: 'center' }}>Loading…</div>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard label="Total Leads" value={stats.total} color="var(--primary)" />
            <StatCard label="Captured Today" value={stats.today} color="var(--accent)" />
            <StatCard label="Qualified" value={stats.qualified} color="#8B5CF6" />
            <StatCard label="Hot Leads" value={stats.hot} color="var(--tag-hot)" />
            <StatCard label="Warm Leads" value={stats.warm} color="var(--tag-warm)" />
            <StatCard label="Cold Leads" value={stats.cold} color="var(--tag-cold)" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
            <div className="card" style={{ padding: 24 }}>
              <div className="section-title">Leads by Rep</div>
              {repList.length === 0 ? (
                <p style={{ color: 'var(--muted)', fontSize: 13 }}>No leads yet.</p>
              ) : repList.map((rep, i) => (
                <div className="bar-row" key={i}>
                  <div className="bar-label">{rep.name}</div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(rep.count / maxRep) * 100}%` }} />
                  </div>
                  <div className="bar-count">{rep.count}</div>
                </div>
              ))}
            </div>

            <div className="card" style={{ padding: 24 }}>
              <div className="section-title">Capture Method</div>
              {Object.entries(stats.bySource).length === 0 ? (
                <p style={{ color: 'var(--muted)', fontSize: 13 }}>No leads yet.</p>
              ) : Object.entries(stats.bySource).map(([src, count]) => (
                <div className="bar-row" key={src}>
                  <div className="bar-label">{SOURCE_LABELS[src] ?? src}</div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(count / stats.total) * 100}%`, background: '#8B5CF6' }} />
                  </div>
                  <div className="bar-count">{count}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: 24 }}>
            <div className="section-title">Recent Leads</div>
            {recentLeads.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontSize: 13 }}>No leads captured yet.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Name</th><th>Company</th><th>Rep</th><th>Tags</th><th>Captured</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLeads.map(lead => (
                    <tr key={lead.id} style={{ cursor: 'default' }}>
                      <td style={{ fontWeight: 600 }}>{lead.raw_name || '—'}</td>
                      <td>{lead.raw_company || '—'}</td>
                      <td style={{ color: 'var(--muted)' }}>{lead.rep_name}</td>
                      <td>
                        {lead.tags.map(t => (
                          <span key={t} className={`tag tag-${t.toLowerCase()}`} style={{ marginRight: 4 }}>{t}</span>
                        ))}
                      </td>
                      <td style={{ color: 'var(--muted)', fontSize: 12 }}>
                        {lead.created_at ? format(lead.created_at, 'dd MMM, HH:mm') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="stat-card" style={{ borderTopColor: color }}>
      <div className="stat-value" style={{ color }}>{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

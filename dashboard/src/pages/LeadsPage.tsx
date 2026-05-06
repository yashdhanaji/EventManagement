import { useEffect, useState, useMemo } from 'react';
import { watchLeads, deleteLead, updateLead } from '../services/firebase';
import type { Lead, AppEvent } from '../types';
import { format } from 'date-fns';
import LeadDetailModal from '../components/LeadDetailModal';
import NewLeadModal from '../components/NewLeadModal';

interface Props { teamId: string; activeEvent: AppEvent; userName: string; userId: string; }

const TAG_FILTERS = ['All', 'Hot', 'Warm', 'Cold'] as const;
const SYNC_FILTERS = ['All', 'synced', 'pending', 'failed'] as const;
const SOURCE_LABELS: Record<string, string> = {
  badge_scan: '🔍 Badge', card_scan: '📇 Card', manual: '✏️ Manual', web: '🌐 Web',
};

function exportCSV(leads: Lead[]) {
  const headers = ['Name', 'Company', 'Job Title', 'Email', 'Phone', 'Tags', 'Rep', 'Source', 'Timeline', 'Budget', 'Priority', 'Decision Maker', 'Notes', 'Captured At'];
  const rows = leads.map(l => [
    l.raw_name, l.raw_company, l.job_title, l.email, l.phone,
    l.tags.join('; '), l.rep_name, l.source_type,
    l.qualification.buying_timeline ?? '', l.qualification.budget_range ?? '',
    l.qualification.follow_up_priority ?? '',
    l.qualification.is_decision_maker !== undefined ? (l.qualification.is_decision_maker ? 'Yes' : 'No') : '',
    l.notes,
    l.created_at ? format(l.created_at, 'dd/MM/yyyy HH:mm') : '',
  ].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`));

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `leads-${Date.now()}.csv`;
  a.click(); URL.revokeObjectURL(url);
}

export default function LeadsPage({ teamId, activeEvent, userName, userId }: Props) {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState<string>('All');
  const [syncFilter, setSyncFilter] = useState<string>('All');
  const [eventFilter, setEventFilter] = useState<'active' | 'all'>('active');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [showNewLead, setShowNewLead] = useState(false);

  const [error, setError] = useState('');

  useEffect(() => {
    const unsub = watchLeads(teamId, (data, err) => {
      if (err) setError(err);
      setLeads(data);
      setLoading(false);
    });
    return unsub;
  }, [teamId]);

  const filtered = useMemo(() => {
    return leads.filter(l => {
      if (eventFilter === 'active' && l.event_id !== activeEvent.id) return false;
      if (tagFilter !== 'All' && !l.tags.includes(tagFilter)) return false;
      if (syncFilter !== 'All' && l.sync_status !== syncFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return l.raw_name.toLowerCase().includes(q) ||
          l.raw_company.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q) ||
          l.rep_name.toLowerCase().includes(q);
      }
      return true;
    });
  }, [leads, eventFilter, tagFilter, syncFilter, search, activeEvent.id]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this lead? This cannot be undone.')) return;
    await deleteLead(id);
    setSelectedLead(null);
  };

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h2>Leads</h2>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>
            {filtered.length} lead{filtered.length !== 1 ? 's' : ''} shown
            {eventFilter === 'active' && ` · ${activeEvent.name}`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-outline btn-sm" onClick={() => exportCSV(filtered)}>⬇ Export CSV</button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowNewLead(true)}>+ Add Lead</button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-wrap">
          <span className="search-icon">🔎</span>
          <input className="search-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, company, email…" />
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(['active', 'all'] as const).map(f => (
            <button key={f} className={`chip ${eventFilter === f ? 'active' : ''}`} onClick={() => setEventFilter(f)}>
              {f === 'active' ? '📍 This Event' : 'All Events'}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {TAG_FILTERS.map(f => (
            <button key={f} className={`chip ${tagFilter === f ? 'active' : ''}`} onClick={() => setTagFilter(f)}>{f}</button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {SYNC_FILTERS.map(f => (
            <button key={f} className={`chip ${syncFilter === f ? 'active' : ''}`} onClick={() => setSyncFilter(f)}>{f}</button>
          ))}
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          ⚠️ Failed to load leads: {error}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--muted)' }}>Loading leads…</div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>No leads found</h3>
          <p>Try adjusting filters or add a lead manually.</p>
          <button className="btn btn-primary" onClick={() => setShowNewLead(true)}>+ Add First Lead</button>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Company</th>
                <th>Email</th>
                <th>Tags</th>
                <th>Source</th>
                <th>Rep</th>
                <th>Status</th>
                <th>Captured</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(lead => (
                <tr key={lead.id} onClick={() => setSelectedLead(lead)}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{lead.raw_name || '(No name)'}</div>
                    {lead.job_title && <div style={{ fontSize: 11, color: 'var(--muted)' }}>{lead.job_title}</div>}
                  </td>
                  <td>{lead.raw_company || '—'}</td>
                  <td style={{ fontSize: 12 }}>{lead.email || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {lead.tags.map(t => (
                        <span key={t} className={`tag tag-${t.toLowerCase()}`}>{t}</span>
                      ))}
                    </div>
                  </td>
                  <td style={{ fontSize: 12 }}>{SOURCE_LABELS[lead.source_type] ?? lead.source_type}</td>
                  <td style={{ fontSize: 12 }}>{lead.rep_name}</td>
                  <td>
                    <span className={`sync-badge sync-${lead.sync_status}`}>
                      {lead.sync_status === 'synced' ? '✓ Synced' : lead.sync_status === 'pending' ? '⏳ Pending' : '✗ Failed'}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                    {lead.created_at ? format(lead.created_at, 'dd MMM, HH:mm') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedLead && (
        <LeadDetailModal
          lead={selectedLead}
          onClose={() => setSelectedLead(null)}
          onDelete={() => handleDelete(selectedLead.id)}
          onUpdate={async (data) => { await updateLead(selectedLead.id, data); setSelectedLead(null); }}
        />
      )}

      {showNewLead && (
        <NewLeadModal
          teamId={teamId}
          eventId={activeEvent.id}
          userId={userId}
          userName={userName}
          onClose={() => setShowNewLead(false)}
        />
      )}
    </div>
  );
}

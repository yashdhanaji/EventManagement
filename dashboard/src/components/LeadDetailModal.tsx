import { useState } from 'react';
import type { Lead } from '../types';
import { format } from 'date-fns';

interface Props {
  lead: Lead;
  onClose: () => void;
  onDelete: () => void;
  onUpdate: (data: Partial<Lead>) => Promise<void>;
}

const TAG_OPTIONS = ['Hot', 'Warm', 'Cold'];
const SOURCE_LABELS: Record<string, string> = {
  badge_scan: '🔍 Badge Scan', card_scan: '📇 Card Scan', manual: '✏️ Manual', web: '🌐 Web',
};

export default function LeadDetailModal({ lead, onClose, onDelete, onUpdate }: Props) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fields, setFields] = useState({ ...lead });

  const set = (key: keyof Lead, val: unknown) => setFields(f => ({ ...f, [key]: val }));

  const handleSave = async () => {
    setSaving(true);
    await onUpdate({
      raw_name: fields.raw_name, raw_company: fields.raw_company,
      job_title: fields.job_title, email: fields.email,
      phone: fields.phone, notes: fields.notes,
      tags: fields.tags, qualification: fields.qualification,
    });
    setSaving(false);
  };

  const toggleTag = (tag: string) => {
    set('tags', fields.tags.includes(tag) ? fields.tags.filter(t => t !== tag) : [...fields.tags, tag]);
  };

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{editing ? 'Edit Lead' : (lead.raw_name || 'Lead Details')}</h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {!editing && <button className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>✏️ Edit</button>}
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="modal-body">
          {editing ? (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={fields.raw_name} onChange={e => set('raw_name', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input className="form-input" value={fields.raw_company} onChange={e => set('raw_company', e.target.value)} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Job Title</label>
                  <input className="form-input" value={fields.job_title} onChange={e => set('job_title', e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={fields.email} onChange={e => set('email', e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={fields.phone} onChange={e => set('phone', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Tags</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {TAG_OPTIONS.map(t => (
                    <button key={t} className="qual-option" style={{ flex: 1 }}
                      onClick={() => toggleTag(t)}
                      data-selected={fields.tags.includes(t)}
                      {...(fields.tags.includes(t) ? { className: 'qual-option selected' } : {})}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={fields.notes} onChange={e => set('notes', e.target.value)} />
              </div>
            </>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
                {lead.tags.map(t => <span key={t} className={`tag tag-${t.toLowerCase()}`}>{t}</span>)}
                <span className="tag tag-manual">{SOURCE_LABELS[lead.source_type] ?? lead.source_type}</span>
                <span className={`sync-badge sync-${lead.sync_status}`}>
                  {lead.sync_status === 'synced' ? '✓ Synced' : lead.sync_status === 'pending' ? '⏳ Pending' : '✗ Failed'}
                </span>
              </div>

              <div className="section-title">Contact Info</div>
              {[
                { icon: '👤', label: 'Name', val: lead.raw_name },
                { icon: '🏢', label: 'Company', val: lead.raw_company },
                { icon: '💼', label: 'Job Title', val: lead.job_title },
                { icon: '📧', label: 'Email', val: lead.email },
                { icon: '📱', label: 'Phone', val: lead.phone },
              ].map(({ icon, label, val }) => val ? (
                <div className="detail-row" key={label}>
                  <span className="detail-icon">{icon}</span>
                  <div><div className="detail-label">{label}</div><div className="detail-value">{val}</div></div>
                </div>
              ) : null)}

              {lead.notes && (
                <>
                  <div className="section-title" style={{ marginTop: 20 }}>Notes</div>
                  <p style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.6 }}>{lead.notes}</p>
                </>
              )}

              {Object.keys(lead.qualification).length > 0 && (
                <>
                  <div className="section-title" style={{ marginTop: 20 }}>Qualification</div>
                  {[
                    { icon: '🕐', label: 'Buying Timeline', val: lead.qualification.buying_timeline },
                    { icon: '💰', label: 'Budget Range', val: lead.qualification.budget_range },
                    { icon: '🔧', label: 'Current Solution', val: lead.qualification.current_solution },
                    { icon: '👤', label: 'Decision Maker', val: lead.qualification.is_decision_maker !== undefined ? (lead.qualification.is_decision_maker ? 'Yes' : 'No') : undefined },
                    { icon: '⭐', label: 'Follow-up Priority', val: lead.qualification.follow_up_priority },
                  ].map(({ icon, label, val }) => val ? (
                    <div className="detail-row" key={label}>
                      <span className="detail-icon">{icon}</span>
                      <div><div className="detail-label">{label}</div><div className="detail-value">{val}</div></div>
                    </div>
                  ) : null)}
                </>
              )}

              <div style={{ marginTop: 20, fontSize: 12, color: 'var(--muted)' }}>
                Captured by <strong>{lead.rep_name}</strong>
                {lead.created_at && ` · ${format(lead.created_at, 'dd MMM yyyy, HH:mm')}`}
              </div>
            </>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-danger btn-sm" onClick={onDelete}>Delete</button>
          {editing ? (
            <>
              <button className="btn btn-outline btn-sm" onClick={() => { setEditing(false); setFields({ ...lead }); }}>Cancel</button>
              <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </>
          ) : (
            <button className="btn btn-outline btn-sm" onClick={onClose}>Close</button>
          )}
        </div>
      </div>
    </div>
  );
}

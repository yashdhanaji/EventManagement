import { useState } from 'react';
import { createLead } from '../services/firebase';
import type { Qualification } from '../types';

interface Props {
  teamId: string;
  eventId: string;
  userId: string;
  userName: string;
  onClose: () => void;
}

const TAGS = ['Hot', 'Warm', 'Cold'];
const TIMELINES = ['Now', '3 months', '6 months', 'Not sure'];
const BUDGETS = ['<5L', '5–20L', '20L+', 'Unknown'];
const PRIORITIES = ['High', 'Medium', 'Low'];

export default function NewLeadModal({ teamId, eventId, userId, userName, onClose }: Props) {
  const [tab, setTab] = useState<'contact' | 'qualify'>('contact');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [rawName, setRawName] = useState('');
  const [rawCompany, setRawCompany] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  const [qual, setQual] = useState<Qualification>({});

  const toggleTag = (t: string) => setTags(prev => prev.includes(t) ? prev.filter(x => x !== t) : [...prev, t]);
  const setQ = (key: keyof Qualification, val: string | boolean | undefined) =>
    setQual(q => ({ ...q, [key]: val }));

  const handleSave = async () => {
    if (!rawName.trim() && !email.trim()) { setError('Enter at least a name or email.'); return; }
    setSaving(true); setError('');
    try {
      await createLead({
        team_id: teamId, event_id: eventId,
        rep_id: userId, rep_name: userName,
        raw_name: rawName.trim(), raw_company: rawCompany.trim(),
        job_title: jobTitle.trim(), email: email.trim(),
        phone: phone.trim(), notes: notes.trim(),
        source_type: 'web', tags, qualification: qual,
        sync_status: 'synced',
      });
      onClose();
    } catch (e: unknown) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>Add New Lead</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="tabs">
            <button className={`tab ${tab === 'contact' ? 'active' : ''}`} onClick={() => setTab('contact')}>Contact Info</button>
            <button className={`tab ${tab === 'qualify' ? 'active' : ''}`} onClick={() => setTab('qualify')}>Qualify</button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          {tab === 'contact' ? (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" value={rawName} onChange={e => setRawName(e.target.value)} placeholder="Rahul Sharma" autoFocus />
                </div>
                <div className="form-group">
                  <label className="form-label">Company</label>
                  <input className="form-input" value={rawCompany} onChange={e => setRawCompany(e.target.value)} placeholder="Acme Pvt. Ltd." />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Job Title</label>
                  <input className="form-input" value={jobTitle} onChange={e => setJobTitle(e.target.value)} placeholder="VP Sales" />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="rahul@acme.com" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+91 98765 43210" />
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea className="form-textarea" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any notes about this contact…" />
              </div>
              <div className="form-group">
                <label className="form-label">Tags</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {TAGS.map(t => (
                    <button key={t} className={`qual-option ${tags.includes(t) ? 'selected' : ''}`}
                      style={{ flex: 1 }} onClick={() => toggleTag(t)}>{t}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <QualBlock label="1. Buying timeline?" options={TIMELINES} value={qual.buying_timeline} onChange={v => setQ('buying_timeline', v)} />
              <QualBlock label="2. Budget range?" options={BUDGETS} value={qual.budget_range} onChange={v => setQ('budget_range', v)} />

              <div className="form-group">
                <label className="form-label">3. Current solution?</label>
                <input className="form-input" value={qual.current_solution ?? ''} onChange={e => setQ('current_solution', e.target.value || undefined)} placeholder="What are they using today?" />
              </div>

              <div className="form-group">
                <label className="form-label">4. Decision maker?</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  {['Yes', 'No'].map(opt => (
                    <button key={opt} className={`qual-option ${qual.is_decision_maker === (opt === 'Yes') && qual.is_decision_maker !== undefined ? 'selected' : ''}`}
                      style={{ flex: 1 }} onClick={() => setQ('is_decision_maker', opt === 'Yes')}>{opt}
                    </button>
                  ))}
                </div>
              </div>

              <QualBlock label="5. Follow-up priority?" options={PRIORITIES} value={qual.follow_up_priority} onChange={v => setQ('follow_up_priority', v)} />
            </>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          {tab === 'contact' ? (
            <button className="btn btn-primary" onClick={() => setTab('qualify')}>Next: Qualify →</button>
          ) : (
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save Lead'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function QualBlock({ label, options, value, onChange }: {
  label: string; options: string[]; value?: string; onChange: (v: string | undefined) => void;
}) {
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <div className="qual-grid">
        {options.map(opt => (
          <button key={opt} className={`qual-option ${value === opt ? 'selected' : ''}`}
            onClick={() => onChange(value === opt ? undefined : opt)}>{opt}
          </button>
        ))}
      </div>
    </div>
  );
}

import { useState } from 'react';
import type { User } from 'firebase/auth';
import type { Team } from '../types';

interface Props { user: User; team: Team | null; }

export default function SettingsPage({ user, team }: Props) {
  const [copied, setCopied] = useState(false);

  const copyId = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div>
      <div className="page-header">
        <h2>Settings</h2>
        <p>Manage your team and account.</p>
      </div>

      <div style={{ display: 'grid', gap: 20, maxWidth: 600 }}>
        <div className="card" style={{ padding: 24 }}>
          <div className="section-title" style={{ marginBottom: 16 }}>Account</div>
          <div className="detail-row">
            <span className="detail-icon">📧</span>
            <div>
              <div className="detail-label">Email</div>
              <div className="detail-value">{user.email}</div>
            </div>
          </div>
          <div className="detail-row">
            <span className="detail-icon">🔑</span>
            <div>
              <div className="detail-label">User ID</div>
              <div className="detail-value" style={{ fontFamily: 'monospace', fontSize: 12 }}>{user.uid}</div>
            </div>
          </div>
        </div>

        {team && (
          <div className="card" style={{ padding: 24 }}>
            <div className="section-title" style={{ marginBottom: 16 }}>Team</div>
            <div className="detail-row">
              <span className="detail-icon">🏢</span>
              <div>
                <div className="detail-label">Team Name</div>
                <div className="detail-value">{team.name}</div>
              </div>
            </div>
            <div className="detail-row">
              <span className="detail-icon">👥</span>
              <div>
                <div className="detail-label">Members</div>
                <div className="detail-value">{team.members.length} member{team.members.length !== 1 ? 's' : ''}</div>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <div className="detail-label" style={{ marginBottom: 8 }}>Team ID — Share this so teammates can join</div>
              <div className="team-id-box">
                <span style={{ flex: 1 }}>{team.id}</span>
                <button className="copy-btn" onClick={() => copyId(team.id)} title="Copy">
                  {copied ? '✓' : '📋'}
                </button>
              </div>
              <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
                Team members open the app (mobile or web) → "Join Team" → paste this ID.
              </p>
            </div>
          </div>
        )}

        <div className="card" style={{ padding: 24 }}>
          <div className="section-title" style={{ marginBottom: 12 }}>How to use without the mobile app</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.7 }}>
            <p style={{ marginBottom: 8 }}>✅ <strong style={{ color: 'var(--text)' }}>Add leads manually</strong> — Go to Leads → click "+ Add Lead" → fill in contact info + qualification questions.</p>
            <p style={{ marginBottom: 8 }}>✅ <strong style={{ color: 'var(--text)' }}>Create events</strong> — Go to Events → click "+ New Event".</p>
            <p style={{ marginBottom: 8 }}>✅ <strong style={{ color: 'var(--text)' }}>View team leads</strong> — All leads captured from mobile appear here in real-time.</p>
            <p style={{ marginBottom: 8 }}>✅ <strong style={{ color: 'var(--text)' }}>Export to CSV</strong> — Go to Leads → click "Export CSV".</p>
            <p>✅ <strong style={{ color: 'var(--text)' }}>Dashboard</strong> — Live stats from all reps, online always.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

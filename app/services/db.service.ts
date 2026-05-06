import * as SQLite from 'expo-sqlite';

let _db: SQLite.SQLiteDatabase | null = null;

function getDB(): SQLite.SQLiteDatabase {
  if (!_db) {
    _db = SQLite.openDatabaseSync('leads.db');
  }
  return _db;
}

export function initDB(): void {
  const db = getDB();
  db.withTransactionSync(() => {
    db.runSync(`
      CREATE TABLE IF NOT EXISTS leads (
        id TEXT PRIMARY KEY,
        team_id TEXT NOT NULL,
        event_id TEXT NOT NULL,
        rep_id TEXT NOT NULL,
        rep_name TEXT NOT NULL,
        raw_name TEXT,
        raw_company TEXT,
        email TEXT,
        phone TEXT,
        job_title TEXT,
        source_type TEXT NOT NULL DEFAULT 'manual',
        raw_scan_data TEXT,
        tags TEXT DEFAULT '[]',
        notes TEXT DEFAULT '',
        qualification TEXT DEFAULT '{}',
        sync_status TEXT NOT NULL DEFAULT 'pending',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `);
    db.runSync(`
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        team_id TEXT NOT NULL,
        name TEXT NOT NULL,
        city TEXT,
        start_date INTEGER,
        end_date INTEGER,
        created_at INTEGER NOT NULL
      )
    `);
    db.runSync(`CREATE INDEX IF NOT EXISTS idx_leads_event ON leads(event_id)`);
    db.runSync(`CREATE INDEX IF NOT EXISTS idx_leads_rep ON leads(rep_id)`);
    db.runSync(`CREATE INDEX IF NOT EXISTS idx_leads_sync ON leads(sync_status)`);
  });
}

export interface LeadRow {
  id: string;
  team_id: string;
  event_id: string;
  rep_id: string;
  rep_name: string;
  raw_name: string;
  raw_company: string;
  email: string;
  phone: string;
  job_title: string;
  source_type: 'badge_scan' | 'card_scan' | 'manual';
  raw_scan_data: string;
  tags: string;
  notes: string;
  qualification: string;
  sync_status: 'pending' | 'synced' | 'failed';
  created_at: number;
  updated_at: number;
}

export function saveLead(lead: LeadRow): void {
  const db = getDB();
  db.runSync(
    `INSERT OR REPLACE INTO leads
      (id, team_id, event_id, rep_id, rep_name, raw_name, raw_company,
       email, phone, job_title, source_type, raw_scan_data, tags, notes,
       qualification, sync_status, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [
      lead.id, lead.team_id, lead.event_id, lead.rep_id, lead.rep_name,
      lead.raw_name, lead.raw_company, lead.email, lead.phone, lead.job_title,
      lead.source_type, lead.raw_scan_data, lead.tags, lead.notes,
      lead.qualification, lead.sync_status, lead.created_at, lead.updated_at,
    ]
  );
}

export function updateLeadSyncStatus(id: string, status: 'pending' | 'synced' | 'failed'): void {
  const db = getDB();
  db.runSync(
    `UPDATE leads SET sync_status = ?, updated_at = ? WHERE id = ?`,
    [status, Date.now(), id]
  );
}

export function getLeads(filters?: { event_id?: string; tag?: string; sync_status?: string }): LeadRow[] {
  const db = getDB();
  let query = 'SELECT * FROM leads WHERE 1=1';
  const params: (string | number)[] = [];

  if (filters?.event_id) {
    query += ' AND event_id = ?';
    params.push(filters.event_id);
  }
  if (filters?.sync_status) {
    query += ' AND sync_status = ?';
    params.push(filters.sync_status);
  }
  if (filters?.tag) {
    query += ` AND tags LIKE ?`;
    params.push(`%"${filters.tag}"%`);
  }

  query += ' ORDER BY created_at DESC';
  return db.getAllSync(query, params) as LeadRow[];
}

export function getLeadById(id: string): LeadRow | null {
  const db = getDB();
  return db.getFirstSync('SELECT * FROM leads WHERE id = ?', [id]) as LeadRow | null;
}

export function getPendingLeads(): LeadRow[] {
  const db = getDB();
  return db.getAllSync(`SELECT * FROM leads WHERE sync_status = 'pending' ORDER BY created_at ASC`) as LeadRow[];
}

export function saveEventLocal(event: {
  id: string; team_id: string; name: string; city?: string;
  start_date?: number; end_date?: number;
}): void {
  const db = getDB();
  db.runSync(
    `INSERT OR REPLACE INTO events (id, team_id, name, city, start_date, end_date, created_at)
     VALUES (?,?,?,?,?,?,?)`,
    [event.id, event.team_id, event.name, event.city ?? '', event.start_date ?? 0, event.end_date ?? 0, Date.now()]
  );
}

export function getEventsLocal(): Array<{ id: string; name: string; city: string; team_id: string }> {
  const db = getDB();
  return db.getAllSync('SELECT * FROM events ORDER BY created_at DESC') as Array<{ id: string; name: string; city: string; team_id: string }>;
}

export function getDashboardStatsLocal(eventId: string): {
  total: number;
  qualified: number;
  byRep: Array<{ name: string; count: number }>;
} {
  const db = getDB();
  const total = (db.getFirstSync('SELECT COUNT(*) as cnt FROM leads WHERE event_id = ?', [eventId]) as { cnt: number })?.cnt ?? 0;
  const qualified = (db.getFirstSync(
    `SELECT COUNT(*) as cnt FROM leads WHERE event_id = ? AND qualification != '{}'`,
    [eventId]
  ) as { cnt: number })?.cnt ?? 0;
  const byRep = db.getAllSync(
    'SELECT rep_name as name, COUNT(*) as count FROM leads WHERE event_id = ? GROUP BY rep_id ORDER BY count DESC',
    [eventId]
  ) as Array<{ name: string; count: number }>;
  return { total, qualified, byRep };
}

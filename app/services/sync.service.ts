import { getPendingLeads, updateLeadSyncStatus, LeadRow } from './db.service';
import { syncLeadToFirestore, FirestoreLead } from './firebase.service';
import { Timestamp } from 'firebase/firestore';

export async function syncPendingLeads(): Promise<{ synced: number; failed: number }> {
  const pending = getPendingLeads();
  let synced = 0;
  let failed = 0;

  await Promise.allSettled(
    pending.map(async (row: LeadRow) => {
      try {
        const firestoreLead: FirestoreLead = {
          team_id: row.team_id,
          event_id: row.event_id,
          rep_id: row.rep_id,
          rep_name: row.rep_name,
          raw_name: row.raw_name,
          raw_company: row.raw_company,
          email: row.email,
          phone: row.phone,
          job_title: row.job_title,
          source_type: row.source_type as FirestoreLead['source_type'],
          raw_scan_data: row.raw_scan_data,
          tags: JSON.parse(row.tags || '[]'),
          notes: row.notes,
          qualification: JSON.parse(row.qualification || '{}'),
          sync_status: 'synced',
          created_at: Timestamp.fromMillis(row.created_at),
          updated_at: Timestamp.fromMillis(row.updated_at),
        };
        await syncLeadToFirestore(row.id, firestoreLead);
        updateLeadSyncStatus(row.id, 'synced');
        synced += 1;
      } catch {
        updateLeadSyncStatus(row.id, 'failed');
        failed += 1;
      }
    })
  );

  return { synced, failed };
}

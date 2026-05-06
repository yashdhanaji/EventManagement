import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();

interface QualificationData {
  buying_timeline?: string;
  budget_range?: string;
  current_solution?: string;
  is_decision_maker?: boolean;
  follow_up_priority?: string;
}

interface LeadData {
  team_id: string;
  event_id: string;
  rep_id: string;
  rep_name: string;
  raw_name?: string;
  raw_company?: string;
  email?: string;
  phone?: string;
  job_title?: string;
  source_type: 'badge_scan' | 'card_scan' | 'manual';
  raw_scan_data?: string;
  tags?: string[];
  notes?: string;
  qualification?: QualificationData;
}

// Validates and writes a lead to Firestore
export const createLead = functions.https.onCall(async (request) => {
  if (!request.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required.');
  }

  const data = request.data as LeadData;

  if (!data.team_id || !data.event_id || !data.rep_id) {
    throw new functions.https.HttpsError('invalid-argument', 'team_id, event_id, and rep_id are required.');
  }

  // Verify requester is a member of the team
  const teamDoc = await db.doc(`teams/${data.team_id}`).get();
  if (!teamDoc.exists) {
    throw new functions.https.HttpsError('not-found', 'Team not found.');
  }
  const teamData = teamDoc.data() as { members: string[] };
  if (!teamData.members.includes(request.auth.uid)) {
    throw new functions.https.HttpsError('permission-denied', 'Not a team member.');
  }

  const leadRef = db.collection('leads').doc();
  await leadRef.set({
    ...data,
    tags: data.tags ?? [],
    notes: data.notes ?? '',
    qualification: data.qualification ?? {},
    sync_status: 'synced',
    created_at: admin.firestore.FieldValue.serverTimestamp(),
    updated_at: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { id: leadRef.id, success: true };
});

// Returns all leads for a team ordered by created_at
export const getTeamLeads = functions.https.onCall(async (request) => {
  if (!request.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required.');
  }

  const { team_id } = request.data as { team_id: string };
  if (!team_id) {
    throw new functions.https.HttpsError('invalid-argument', 'team_id is required.');
  }

  const teamDoc = await db.doc(`teams/${team_id}`).get();
  if (!teamDoc.exists) {
    throw new functions.https.HttpsError('not-found', 'Team not found.');
  }
  const teamData = teamDoc.data() as { members: string[] };
  if (!teamData.members.includes(request.auth.uid)) {
    throw new functions.https.HttpsError('permission-denied', 'Not a team member.');
  }

  const snap = await db
    .collection('leads')
    .where('team_id', '==', team_id)
    .orderBy('created_at', 'desc')
    .get();

  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
});

// Returns aggregated counts per rep and qualification status for an event
export const getDashboardStats = functions.https.onCall(async (request) => {
  if (!request.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required.');
  }

  const { event_id } = request.data as { event_id: string };
  if (!event_id) {
    throw new functions.https.HttpsError('invalid-argument', 'event_id is required.');
  }

  const snap = await db
    .collection('leads')
    .where('event_id', '==', event_id)
    .get();

  const byRep: Record<string, { name: string; count: number; qualified: number }> = {};
  let qualified = 0;

  snap.docs.forEach((doc) => {
    const data = doc.data() as LeadData & { qualification?: QualificationData };
    const { rep_id, rep_name } = data;
    if (!byRep[rep_id]) {
      byRep[rep_id] = { name: rep_name, count: 0, qualified: 0 };
    }
    byRep[rep_id].count += 1;
    const hasQual = data.qualification && Object.keys(data.qualification).length > 0;
    if (hasQual) {
      byRep[rep_id].qualified += 1;
      qualified += 1;
    }
  });

  return {
    total: snap.size,
    qualified,
    unqualified: snap.size - qualified,
    byRep: Object.entries(byRep).map(([rep_id, stats]) => ({ rep_id, ...stats })),
  };
});

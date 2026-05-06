import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import {
  doc, setDoc, getDoc, collection, addDoc, query, where,
  orderBy, getDocs, serverTimestamp, updateDoc, onSnapshot,
  Timestamp,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase.config';

// ── Auth ──────────────────────────────────────────────────────────────────────

export async function signUp(email: string, password: string): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signIn(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth);
}

// ── Teams ─────────────────────────────────────────────────────────────────────

export async function createTeam(uid: string, name: string): Promise<string> {
  const ref = doc(collection(db, 'teams'));
  await setDoc(ref, {
    name,
    created_by: uid,
    members: [uid],
    created_at: serverTimestamp(),
  });
  return ref.id;
}

export async function getTeam(teamId: string): Promise<{ id: string; name: string; members: string[] } | null> {
  const snap = await getDoc(doc(db, 'teams', teamId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as { name: string; members: string[] }) };
}

export async function joinTeamByCode(uid: string, teamId: string): Promise<boolean> {
  const ref = doc(db, 'teams', teamId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return false;
  const data = snap.data() as { members: string[] };
  if (!data.members.includes(uid)) {
    await updateDoc(ref, { members: [...data.members, uid] });
  }
  return true;
}

// ── Events ────────────────────────────────────────────────────────────────────

export async function createEvent(teamId: string, eventData: {
  name: string; city: string; start_date: Date; end_date: Date;
}): Promise<string> {
  const ref = doc(collection(db, 'events'));
  await setDoc(ref, {
    team_id: teamId,
    name: eventData.name,
    city: eventData.city,
    start_date: Timestamp.fromDate(eventData.start_date),
    end_date: Timestamp.fromDate(eventData.end_date),
    created_at: serverTimestamp(),
  });
  return ref.id;
}

export async function getTeamEvents(teamId: string): Promise<Array<{ id: string; name: string; city: string }>> {
  const q = query(collection(db, 'events'), where('team_id', '==', teamId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as { name: string; city: string }) }));
}

// ── Leads ─────────────────────────────────────────────────────────────────────

export interface FirestoreLead {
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
  tags: string[];
  notes: string;
  qualification: {
    buying_timeline?: string;
    budget_range?: string;
    current_solution?: string;
    is_decision_maker?: boolean;
    follow_up_priority?: string;
  };
  sync_status: 'pending' | 'synced' | 'failed';
  created_at: Timestamp | null;
  updated_at: Timestamp | null;
}

export async function syncLeadToFirestore(leadId: string, lead: FirestoreLead): Promise<void> {
  const ref = doc(db, 'leads', leadId);
  await setDoc(ref, {
    ...lead,
    sync_status: 'synced',
    updated_at: serverTimestamp(),
    created_at: lead.created_at ?? serverTimestamp(),
  });
}

export async function getTeamLeads(teamId: string): Promise<Array<FirestoreLead & { id: string }>> {
  const q = query(
    collection(db, 'leads'),
    where('team_id', '==', teamId),
    orderBy('created_at', 'desc')
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as FirestoreLead) }));
}

export function subscribeToTeamLeadCounts(
  eventId: string,
  callback: (stats: { total: number; byRep: Record<string, { name: string; count: number }> }) => void
): () => void {
  const q = query(collection(db, 'leads'), where('event_id', '==', eventId));
  return onSnapshot(q, (snap) => {
    const byRep: Record<string, { name: string; count: number }> = {};
    snap.docs.forEach((d) => {
      const data = d.data() as FirestoreLead;
      if (!byRep[data.rep_id]) {
        byRep[data.rep_id] = { name: data.rep_name, count: 0 };
      }
      byRep[data.rep_id].count += 1;
    });
    callback({ total: snap.size, byRep });
  });
}

import { initializeApp } from 'firebase/app';
import {
  getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut as fbSignOut, onAuthStateChanged, type User,
} from 'firebase/auth';
import {
  getFirestore, collection, doc, setDoc, getDoc, getDocs, addDoc,
  query, where, orderBy, onSnapshot, serverTimestamp, updateDoc,
  Timestamp, deleteDoc,
} from 'firebase/firestore';
import type { Team, AppEvent, Lead, Qualification } from '../types';

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

export const auth = getAuth(app);
export const db = getFirestore(app);

// ── Auth ──────────────────────────────────────────────────────────────────────

export const signIn = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password);

export const signUp = (email: string, password: string) =>
  createUserWithEmailAndPassword(auth, email, password);

export const signOut = () => fbSignOut(auth);

export const watchAuth = (cb: (user: User | null) => void) =>
  onAuthStateChanged(auth, cb);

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

export async function getTeam(teamId: string): Promise<Team | null> {
  const snap = await getDoc(doc(db, 'teams', teamId));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    id: snap.id,
    name: d.name,
    created_by: d.created_by,
    members: d.members ?? [],
    created_at: d.created_at?.toDate() ?? null,
  };
}

export async function joinTeam(uid: string, teamId: string): Promise<boolean> {
  const ref = doc(db, 'teams', teamId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return false;
  const members: string[] = snap.data()?.members ?? [];
  if (!members.includes(uid)) {
    await updateDoc(ref, { members: [...members, uid] });
  }
  return true;
}

// ── Events ────────────────────────────────────────────────────────────────────

export async function createEvent(teamId: string, data: {
  name: string; city: string; start_date: Date; end_date: Date;
}): Promise<string> {
  const ref = doc(collection(db, 'events'));
  await setDoc(ref, {
    team_id: teamId,
    name: data.name,
    city: data.city,
    start_date: Timestamp.fromDate(data.start_date),
    end_date: Timestamp.fromDate(data.end_date),
    created_at: serverTimestamp(),
  });
  return ref.id;
}

export async function getTeamEvents(teamId: string): Promise<AppEvent[]> {
  const q = query(collection(db, 'events'), where('team_id', '==', teamId));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    team_id: d.data().team_id,
    name: d.data().name,
    city: d.data().city ?? '',
    start_date: d.data().start_date?.toDate() ?? null,
    end_date: d.data().end_date?.toDate() ?? null,
  }));
}

// ── Leads ─────────────────────────────────────────────────────────────────────

export async function createLead(lead: Omit<Lead, 'id' | 'created_at' | 'updated_at'>): Promise<string> {
  const ref = doc(collection(db, 'leads'));
  await setDoc(ref, {
    ...lead,
    sync_status: 'synced',
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
  });
  return ref.id;
}

export async function updateLead(id: string, data: Partial<Lead>): Promise<void> {
  await updateDoc(doc(db, 'leads', id), {
    ...data,
    updated_at: serverTimestamp(),
  });
}

export async function deleteLead(id: string): Promise<void> {
  await deleteDoc(doc(db, 'leads', id));
}

export function watchLeads(
  teamId: string,
  cb: (leads: Lead[], error?: string) => void,
): () => void {
  // No orderBy — avoids composite index requirement. We sort client-side.
  const q = query(
    collection(db, 'leads'),
    where('team_id', '==', teamId),
  );
  return onSnapshot(q, (snap) => {
    const leads = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        team_id: data.team_id ?? '',
        event_id: data.event_id ?? '',
        rep_id: data.rep_id ?? '',
        rep_name: data.rep_name ?? '',
        raw_name: data.raw_name ?? '',
        raw_company: data.raw_company ?? '',
        email: data.email ?? '',
        phone: data.phone ?? '',
        job_title: data.job_title ?? '',
        source_type: data.source_type ?? 'manual',
        tags: data.tags ?? [],
        notes: data.notes ?? '',
        qualification: data.qualification ?? {},
        sync_status: data.sync_status ?? 'synced',
        created_at: data.created_at?.toDate() ?? null,
        updated_at: data.updated_at?.toDate() ?? null,
      } as Lead;
    });
    // Sort newest-first client-side (avoids composite index)
    leads.sort((a, b) => (b.created_at?.getTime() ?? 0) - (a.created_at?.getTime() ?? 0));
    cb(leads);
  }, (err) => {
    console.error('watchLeads error:', err.code, err.message);
    cb([], err.message);
  });
}

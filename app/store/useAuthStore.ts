import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../config/firebase.config';
import { signIn, signUp, signOut as fbSignOut } from '../services/firebase.service';

interface AuthState {
  user: User | null;
  teamId: string | null;
  loading: boolean;
  error: string | null;
  setTeamId: (id: string) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  initialize: () => () => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  teamId: null,
  loading: true,
  error: null,

  setTeamId: (id) => {
    set({ teamId: id });
    SecureStore.setItemAsync('teamId', id);
  },

  login: async (email, password) => {
    set({ error: null });
    try {
      await signIn(email, password);
    } catch (e: unknown) {
      set({ error: (e as Error).message });
      throw e;
    }
  },

  register: async (email, password) => {
    set({ error: null });
    try {
      await signUp(email, password);
    } catch (e: unknown) {
      set({ error: (e as Error).message });
      throw e;
    }
  },

  logout: async () => {
    await fbSignOut();
    await SecureStore.deleteItemAsync('teamId');
    set({ user: null, teamId: null });
  },

  clearError: () => set({ error: null }),

  initialize: () => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      let teamId: string | null = null;
      if (user) {
        teamId = await SecureStore.getItemAsync('teamId');
      }
      set({ user, teamId, loading: false });
    });
    return unsub;
  },
}));

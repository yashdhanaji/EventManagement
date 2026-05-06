import { create } from 'zustand';
import { getTeamEvents, createEvent } from '../services/firebase.service';
import { saveEventLocal, getEventsLocal } from '../services/db.service';

export interface AppEvent {
  id: string;
  name: string;
  city: string;
  team_id?: string;
}

interface EventState {
  events: AppEvent[];
  activeEvent: AppEvent | null;
  loading: boolean;
  setActiveEvent: (event: AppEvent) => void;
  fetchEvents: (teamId: string) => Promise<void>;
  createEvent: (teamId: string, data: { name: string; city: string; start_date: Date; end_date: Date }) => Promise<void>;
  loadLocalEvents: () => void;
}

export const useEventStore = create<EventState>((set) => ({
  events: [],
  activeEvent: null,
  loading: false,

  setActiveEvent: (event) => set({ activeEvent: event }),

  loadLocalEvents: () => {
    const local = getEventsLocal();
    set({ events: local });
  },

  fetchEvents: async (teamId) => {
    set({ loading: true });
    try {
      const remote = await getTeamEvents(teamId);
      const mapped: AppEvent[] = remote.map((e) => ({ ...e, team_id: teamId }));
      mapped.forEach((e) => saveEventLocal({ id: e.id, team_id: teamId, name: e.name, city: e.city }));
      set({ events: mapped });
    } catch {
      const local = getEventsLocal();
      set({ events: local });
    } finally {
      set({ loading: false });
    }
  },

  createEvent: async (teamId, data) => {
    const id = await createEvent(teamId, data);
    const newEvent: AppEvent = { id, name: data.name, city: data.city, team_id: teamId };
    saveEventLocal({
      id,
      team_id: teamId,
      name: data.name,
      city: data.city,
      start_date: data.start_date.getTime(),
      end_date: data.end_date.getTime(),
    });
    set((s) => ({ events: [newEvent, ...s.events] }));
  },
}));

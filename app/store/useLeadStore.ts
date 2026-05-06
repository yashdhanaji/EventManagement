import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { saveLead, getLeads, getLeadById, LeadRow } from '../services/db.service';
import { syncPendingLeads } from '../services/sync.service';

export interface Lead {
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
  created_at: number;
  updated_at: number;
}

export interface DraftLead {
  raw_name: string;
  raw_company: string;
  email: string;
  phone: string;
  job_title: string;
  source_type: 'badge_scan' | 'card_scan' | 'manual';
  raw_scan_data: string;
  notes: string;
  tags: string[];
}

interface LeadState {
  leads: Lead[];
  draft: DraftLead | null;
  syncing: boolean;
  setDraft: (d: DraftLead) => void;
  clearDraft: () => void;
  saveLead: (params: {
    draft: DraftLead;
    qualification: Lead['qualification'];
    teamId: string;
    eventId: string;
    repId: string;
    repName: string;
  }) => Lead;
  fetchLeads: (filters?: { event_id?: string; tag?: string; sync_status?: string }) => void;
  getById: (id: string) => Lead | null;
  triggerSync: () => Promise<void>;
}

function rowToLead(row: LeadRow): Lead {
  return {
    ...row,
    tags: JSON.parse(row.tags || '[]'),
    qualification: JSON.parse(row.qualification || '{}'),
  };
}

export const useLeadStore = create<LeadState>((set, get) => ({
  leads: [],
  draft: null,
  syncing: false,

  setDraft: (d) => set({ draft: d }),
  clearDraft: () => set({ draft: null }),

  saveLead: ({ draft, qualification, teamId, eventId, repId, repName }) => {
    const now = Date.now();
    const lead: Lead = {
      id: uuidv4(),
      team_id: teamId,
      event_id: eventId,
      rep_id: repId,
      rep_name: repName,
      ...draft,
      qualification,
      sync_status: 'pending',
      created_at: now,
      updated_at: now,
    };

    const row: LeadRow = {
      ...lead,
      tags: JSON.stringify(lead.tags),
      qualification: JSON.stringify(lead.qualification),
    };
    saveLead(row);

    set((s) => ({ leads: [lead, ...s.leads] }));
    return lead;
  },

  fetchLeads: (filters) => {
    const rows = getLeads(filters);
    set({ leads: rows.map(rowToLead) });
  },

  getById: (id) => {
    const row = getLeadById(id);
    return row ? rowToLead(row) : null;
  },

  triggerSync: async () => {
    if (get().syncing) return;
    set({ syncing: true });
    try {
      await syncPendingLeads();
      const rows = getLeads();
      set({ leads: rows.map(rowToLead) });
    } finally {
      set({ syncing: false });
    }
  },
}));

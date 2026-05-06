export interface Team {
  id: string;
  name: string;
  created_by: string;
  members: string[];
  created_at: Date | null;
}

export interface AppEvent {
  id: string;
  team_id: string;
  name: string;
  city: string;
  start_date: Date | null;
  end_date: Date | null;
}

export interface Qualification {
  buying_timeline?: string;
  budget_range?: string;
  current_solution?: string;
  is_decision_maker?: boolean;
  follow_up_priority?: string;
}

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
  source_type: 'badge_scan' | 'card_scan' | 'manual' | 'web';
  tags: string[];
  notes: string;
  qualification: Qualification;
  sync_status: 'pending' | 'synced' | 'failed';
  created_at: Date | null;
  updated_at: Date | null;
}

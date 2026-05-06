import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, TextInput,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useLeadStore, Lead } from '../store/useLeadStore';
import { useEventStore } from '../store/useEventStore';
import { COLORS } from '../components/theme';
import type { RootStackParamList } from '../navigation/types';
import { format } from 'date-fns';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const TAG_COLORS: Record<string, string> = {
  Hot: COLORS.tagHot,
  Warm: COLORS.tagWarm,
  Cold: COLORS.tagCold,
};

const SYNC_COLORS: Record<string, string> = {
  synced: COLORS.success,
  pending: COLORS.warning,
  failed: COLORS.danger,
};

type FilterTag = 'All' | 'Hot' | 'Warm' | 'Cold';
type FilterSync = 'All' | 'pending' | 'synced' | 'failed';

export default function MyLeadsScreen() {
  const navigation = useNavigation<Nav>();
  const { leads, fetchLeads, triggerSync, syncing } = useLeadStore();
  const { activeEvent } = useEventStore();

  const [tagFilter, setTagFilter] = useState<FilterTag>('All');
  const [syncFilter, setSyncFilter] = useState<FilterSync>('All');
  const [search, setSearch] = useState('');

  useFocusEffect(
    useCallback(() => {
      fetchLeads({ event_id: activeEvent?.id });
    }, [activeEvent?.id])
  );

  const filtered = leads.filter((lead) => {
    if (tagFilter !== 'All' && !lead.tags.includes(tagFilter)) return false;
    if (syncFilter !== 'All' && lead.sync_status !== syncFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        lead.raw_name.toLowerCase().includes(q) ||
        lead.raw_company.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const pendingCount = leads.filter((l) => l.sync_status === 'pending').length;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>My Leads</Text>
        <TouchableOpacity onPress={triggerSync} disabled={syncing} style={styles.syncBtn}>
          <Text style={styles.syncText}>{syncing ? 'Syncing...' : `Sync${pendingCount > 0 ? ` (${pendingCount})` : ''}`}</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.search}
        value={search}
        onChangeText={setSearch}
        placeholder="Search by name, company or email..."
        placeholderTextColor={COLORS.placeholder}
      />

      <View style={styles.filterSection}>
        <ScrollChips
          label="Tag:"
          options={['All', 'Hot', 'Warm', 'Cold']}
          selected={tagFilter}
          onSelect={(v) => setTagFilter(v as FilterTag)}
          getColor={(v) => v === 'All' ? COLORS.primary : TAG_COLORS[v] ?? COLORS.primary}
        />
        <ScrollChips
          label="Status:"
          options={['All', 'pending', 'synced', 'failed']}
          selected={syncFilter}
          onSelect={(v) => setSyncFilter(v as FilterSync)}
          getColor={(v) => v === 'All' ? COLORS.primary : SYNC_COLORS[v] ?? COLORS.primary}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <LeadCard lead={item} onPress={() => navigation.navigate('LeadDetail', { leadId: item.id })} />}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={syncing} onRefresh={triggerSync} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>No leads yet. Start capturing!</Text>
          </View>
        }
      />
    </View>
  );
}

function LeadCard({ lead, onPress }: { lead: Lead; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.cardTop}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardName} numberOfLines={1}>{lead.raw_name || '(No name)'}</Text>
          <Text style={styles.cardCompany} numberOfLines={1}>{lead.raw_company || '—'}</Text>
        </View>
        <View style={[styles.syncDot, { backgroundColor: SYNC_COLORS[lead.sync_status] ?? COLORS.muted }]} />
      </View>
      <View style={styles.cardBottom}>
        <View style={styles.tagRow}>
          {lead.tags.map((tag) => (
            <View key={tag} style={[styles.tag, { backgroundColor: (TAG_COLORS[tag] ?? COLORS.primary) + '20', borderColor: TAG_COLORS[tag] ?? COLORS.primary }]}>
              <Text style={[styles.tagText, { color: TAG_COLORS[tag] ?? COLORS.primary }]}>{tag}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.timestamp}>{format(new Date(lead.created_at), 'dd MMM, HH:mm')}</Text>
      </View>
    </TouchableOpacity>
  );
}

function ScrollChips({
  label, options, selected, onSelect, getColor,
}: {
  label: string;
  options: string[];
  selected: string;
  onSelect: (v: string) => void;
  getColor: (v: string) => string;
}) {
  return (
    <View style={chipStyles.row}>
      <Text style={chipStyles.label}>{label}</Text>
      {options.map((opt) => {
        const active = selected === opt;
        const color = getColor(opt);
        return (
          <TouchableOpacity
            key={opt}
            style={[chipStyles.chip, active && { backgroundColor: color, borderColor: color }]}
            onPress={() => onSelect(opt)}
          >
            <Text style={[chipStyles.chipText, active && { color: '#fff' }]}>{opt}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const chipStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.muted, marginRight: 2 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16,
    borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.inputBg,
  },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.text },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  syncBtn: { backgroundColor: COLORS.primary + '15', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  syncText: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
  search: {
    marginHorizontal: 20, marginBottom: 12,
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 14,
    color: COLORS.text, backgroundColor: COLORS.inputBg,
  },
  filterSection: { paddingHorizontal: 20, marginBottom: 4 },
  list: { paddingHorizontal: 20, paddingBottom: 24 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 1,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  cardName: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  cardCompany: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  syncDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tagRow: { flexDirection: 'row', gap: 6 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  tagText: { fontSize: 11, fontWeight: '700' },
  timestamp: { fontSize: 11, color: COLORS.muted },
  empty: { alignItems: 'center', paddingTop: 80 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, color: COLORS.muted },
});

import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { useLeadStore } from '../store/useLeadStore';
import { COLORS } from '../components/theme';
import type { RootStackParamList } from '../navigation/types';
import { format } from 'date-fns';

type Props = NativeStackScreenProps<RootStackParamList, 'LeadDetail'>;
type Nav = NativeStackNavigationProp<RootStackParamList>;

const TAG_COLORS: Record<string, string> = {
  Hot: COLORS.tagHot,
  Warm: COLORS.tagWarm,
  Cold: COLORS.tagCold,
};

const SYNC_LABELS: Record<string, string> = {
  synced: '✓ Synced',
  pending: '⏳ Pending Sync',
  failed: '✗ Sync Failed',
};

const SYNC_BG: Record<string, string> = {
  synced: '#D1FAE5',
  pending: '#FEF3C7',
  failed: '#FEE2E2',
};

const SYNC_TEXT: Record<string, string> = {
  synced: COLORS.success,
  pending: COLORS.warning,
  failed: COLORS.danger,
};

export default function LeadDetailScreen({ route }: Props) {
  const navigation = useNavigation<Nav>();
  const { leadId } = route.params;
  const getById = useLeadStore((s) => s.getById);
  const lead = getById(leadId);

  if (!lead) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>Lead not found</Text>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.back}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const q = lead.qualification;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{lead.raw_name || '(No name)'}</Text>
          <Text style={styles.company}>{lead.job_title ? `${lead.job_title} @ ` : ''}{lead.raw_company || '—'}</Text>
        </View>
        <View style={[styles.syncBadge, { backgroundColor: SYNC_BG[lead.sync_status] }]}>
          <Text style={[styles.syncText, { color: SYNC_TEXT[lead.sync_status] }]}>
            {SYNC_LABELS[lead.sync_status]}
          </Text>
        </View>
      </View>

      <View style={styles.tagRow}>
        {lead.tags.map((tag) => (
          <View key={tag} style={[styles.tag, { backgroundColor: TAG_COLORS[tag] + '20', borderColor: TAG_COLORS[tag] }]}>
            <Text style={[styles.tagText, { color: TAG_COLORS[tag] }]}>{tag}</Text>
          </View>
        ))}
        <Text style={styles.sourceChip}>
          {lead.source_type === 'badge_scan' ? '🔍 Badge' : lead.source_type === 'card_scan' ? '📇 Card' : '✏️ Manual'}
        </Text>
      </View>

      <Section title="Contact Info">
        <InfoRow icon="📧" label="Email" value={lead.email} />
        <InfoRow icon="📱" label="Phone" value={lead.phone} />
      </Section>

      {lead.notes ? (
        <Section title="Notes">
          <Text style={styles.noteText}>{lead.notes}</Text>
        </Section>
      ) : null}

      {Object.keys(q).length > 0 && (
        <Section title="Qualification">
          {q.buying_timeline && <InfoRow icon="🕐" label="Buying Timeline" value={q.buying_timeline} />}
          {q.budget_range && <InfoRow icon="💰" label="Budget Range" value={q.budget_range} />}
          {q.current_solution && <InfoRow icon="🔧" label="Current Solution" value={q.current_solution} />}
          {q.is_decision_maker !== undefined && (
            <InfoRow icon="👤" label="Decision Maker" value={q.is_decision_maker ? 'Yes' : 'No'} />
          )}
          {q.follow_up_priority && <InfoRow icon="⭐" label="Follow-up Priority" value={q.follow_up_priority} />}
        </Section>
      )}

      <Text style={styles.timestamp}>
        Captured {format(new Date(lead.created_at), 'dd MMM yyyy, HH:mm')}
      </Text>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={secStyles.container}>
      <Text style={secStyles.title}>{title}</Text>
      <View style={secStyles.box}>{children}</View>
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  if (!value) return null;
  return (
    <View style={secStyles.row}>
      <Text style={secStyles.icon}>{icon}</Text>
      <View>
        <Text style={secStyles.label}>{label}</Text>
        <Text style={secStyles.value}>{value}</Text>
      </View>
    </View>
  );
}

const secStyles = StyleSheet.create({
  container: { marginBottom: 20 },
  title: { fontSize: 13, fontWeight: '700', color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 8 },
  box: { backgroundColor: COLORS.card, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  icon: { fontSize: 18, marginRight: 12, marginTop: 2 },
  label: { fontSize: 12, color: COLORS.muted, marginBottom: 2 },
  value: { fontSize: 15, color: COLORS.text, fontWeight: '500' },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  notFound: { fontSize: 16, color: COLORS.muted },
  back: { color: COLORS.primary, marginTop: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 },
  name: { fontSize: 26, fontWeight: '800', color: COLORS.text, flexWrap: 'wrap' },
  company: { fontSize: 15, color: COLORS.muted, marginTop: 4 },
  syncBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, marginLeft: 8 },
  syncText: { fontSize: 12, fontWeight: '700' },
  tagRow: { flexDirection: 'row', gap: 8, marginBottom: 24, flexWrap: 'wrap' },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1.5 },
  tagText: { fontSize: 13, fontWeight: '700' },
  sourceChip: {
    fontSize: 12, color: COLORS.muted, backgroundColor: COLORS.inputBg,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
  },
  noteText: { fontSize: 15, color: COLORS.text, lineHeight: 22 },
  timestamp: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginTop: 8 },
});

import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity,
} from 'react-native';
import { useAuthStore } from '../store/useAuthStore';
import { useEventStore } from '../store/useEventStore';
import { subscribeToTeamLeadCounts } from '../services/firebase.service';
import { getDashboardStatsLocal } from '../services/db.service';
import { COLORS } from '../components/theme';
import NetInfo from '@react-native-community/netinfo';

interface RepStat {
  name: string;
  count: number;
}

interface Stats {
  total: number;
  qualified: number;
  byRep: RepStat[];
  isLive: boolean;
}

export default function DashboardScreen() {
  const { teamId } = useAuthStore();
  const { activeEvent, events } = useEventStore();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeEvent) {
      setLoading(false);
      return;
    }

    let unsub: (() => void) | null = null;

    NetInfo.fetch().then((state) => {
      if (state.isConnected) {
        unsub = subscribeToTeamLeadCounts(activeEvent.id, ({ total, byRep }) => {
          const localStats = getDashboardStatsLocal(activeEvent.id);
          setStats({
            total,
            qualified: localStats.qualified,
            byRep: Object.values(byRep).sort((a, b) => b.count - a.count),
            isLive: true,
          });
          setLoading(false);
        });
      } else {
        const local = getDashboardStatsLocal(activeEvent.id);
        setStats({
          total: local.total,
          qualified: local.qualified,
          byRep: local.byRep,
          isLive: false,
        });
        setLoading(false);
      }
    });

    return () => { unsub?.(); };
  }, [activeEvent?.id]);

  if (!activeEvent) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyIcon}>📊</Text>
        <Text style={styles.emptyText}>No event selected.</Text>
        <Text style={styles.emptySubText}>Select an event from the Capture tab to see stats.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Dashboard</Text>
        {stats && (
          <View style={[styles.liveBadge, { backgroundColor: stats.isLive ? '#D1FAE5' : '#FEF3C7' }]}>
            <Text style={[styles.liveText, { color: stats.isLive ? COLORS.success : COLORS.warning }]}>
              {stats.isLive ? '🔴 Live' : '📵 Offline'}
            </Text>
          </View>
        )}
      </View>

      <Text style={styles.eventName}>📍 {activeEvent.name}</Text>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} size="large" style={{ marginTop: 60 }} />
      ) : stats ? (
        <>
          <View style={styles.statsRow}>
            <StatCard label="Total Leads" value={stats.total} color={COLORS.primary} />
            <StatCard label="Qualified" value={stats.qualified} color={COLORS.accent} />
            <StatCard label="Unqualified" value={stats.total - stats.qualified} color={COLORS.warning} />
          </View>

          <Text style={styles.sectionTitle}>Leads by Rep</Text>
          {stats.byRep.length === 0 ? (
            <Text style={styles.emptyRepText}>No leads captured yet for this event.</Text>
          ) : (
            stats.byRep.map((rep, i) => (
              <View key={rep.name + i} style={styles.repRow}>
                <View style={styles.repAvatar}>
                  <Text style={styles.repAvatarText}>{rep.name[0]?.toUpperCase() ?? '?'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.repName}>{rep.name}</Text>
                  <View style={styles.repBar}>
                    <View
                      style={[
                        styles.repBarFill,
                        { width: `${Math.max(4, (rep.count / (stats.total || 1)) * 100)}%`, backgroundColor: COLORS.primary },
                      ]}
                    />
                  </View>
                </View>
                <Text style={styles.repCount}>{rep.count}</Text>
              </View>
            ))
          )}
        </>
      ) : null}
    </ScrollView>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={[statStyles.card, { borderTopColor: color }]}>
      <Text style={[statStyles.value, { color }]}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderTopWidth: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 1,
  },
  value: { fontSize: 32, fontWeight: '800', marginBottom: 4 },
  label: { fontSize: 12, color: COLORS.muted, fontWeight: '600', textAlign: 'center' },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center', padding: 32 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.text },
  liveBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  liveText: { fontSize: 12, fontWeight: '700' },
  eventName: { fontSize: 14, color: COLORS.muted, marginBottom: 24 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 28 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 16 },
  repRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  repAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  repAvatarText: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  repName: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  repBar: { height: 6, backgroundColor: COLORS.border, borderRadius: 3, overflow: 'hidden' },
  repBarFill: { height: '100%', borderRadius: 3 },
  repCount: { fontSize: 20, fontWeight: '800', color: COLORS.text, minWidth: 28, textAlign: 'right' },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  emptySubText: { fontSize: 14, color: COLORS.muted, textAlign: 'center', marginTop: 6 },
  emptyRepText: { fontSize: 14, color: COLORS.muted, textAlign: 'center', paddingVertical: 20 },
});

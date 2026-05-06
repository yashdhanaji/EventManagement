import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useAuthStore } from '../store/useAuthStore';
import { useEventStore } from '../store/useEventStore';
import { createTeam, joinTeamByCode } from '../services/firebase.service';
import { COLORS } from '../components/theme';

export default function OnboardingScreen() {
  const { user, teamId, setTeamId } = useAuthStore();
  const { events, fetchEvents, createEvent, setActiveEvent, activeEvent, loading: eventsLoading } = useEventStore();

  const [step, setStep] = useState<'team' | 'event'>(teamId ? 'event' : 'team');
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [teamName, setTeamName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);

  const [showCreateEvent, setShowCreateEvent] = useState(false);
  const [eventName, setEventName] = useState('');
  const [eventCity, setEventCity] = useState('');

  useEffect(() => {
    if (teamId) {
      fetchEvents(teamId);
      setStep('event');
    }
  }, [teamId]);

  const handleTeamSubmit = async () => {
    if (!user) return;
    setLoading(true);
    try {
      let id: string;
      if (mode === 'create') {
        if (!teamName.trim()) { Alert.alert('Required', 'Enter a team name'); return; }
        id = await createTeam(user.uid, teamName.trim());
      } else {
        if (!joinCode.trim()) { Alert.alert('Required', 'Enter a team code'); return; }
        const ok = await joinTeamByCode(user.uid, joinCode.trim());
        if (!ok) { Alert.alert('Not found', 'Team code not found. Ask your admin for the team ID.'); return; }
        id = joinCode.trim();
      }
      setTeamId(id);
      setStep('event');
      fetchEvents(id);
    } catch (e: unknown) {
      Alert.alert('Error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async () => {
    if (!teamId) return;
    if (!eventName.trim()) { Alert.alert('Required', 'Enter an event name'); return; }
    setLoading(true);
    try {
      const now = new Date();
      const end = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
      await createEvent(teamId, { name: eventName.trim(), city: eventCity.trim() || 'India', start_date: now, end_date: end });
      setShowCreateEvent(false);
      setEventName('');
      setEventCity('');
    } catch (e: unknown) {
      Alert.alert('Error', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectEvent = (ev: { id: string; name: string; city: string }) => {
    setActiveEvent(ev);
  };

  if (step === 'team') {
    return (
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Set Up Your Team</Text>
          <Text style={styles.sub}>Create a new team or join an existing one to share leads with your colleagues.</Text>

          <View style={styles.toggle}>
            <TouchableOpacity
              style={[styles.toggleBtn, mode === 'create' && styles.toggleActive]}
              onPress={() => setMode('create')}
            >
              <Text style={[styles.toggleText, mode === 'create' && styles.toggleTextActive]}>Create Team</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, mode === 'join' && styles.toggleActive]}
              onPress={() => setMode('join')}
            >
              <Text style={[styles.toggleText, mode === 'join' && styles.toggleTextActive]}>Join Team</Text>
            </TouchableOpacity>
          </View>

          {mode === 'create' ? (
            <>
              <Text style={styles.label}>Team Name</Text>
              <TextInput style={styles.input} value={teamName} onChangeText={setTeamName} placeholder="Acme Sales Team" placeholderTextColor={COLORS.placeholder} />
            </>
          ) : (
            <>
              <Text style={styles.label}>Team ID / Code</Text>
              <TextInput style={styles.input} value={joinCode} onChangeText={setJoinCode} placeholder="Paste team ID from admin" placeholderTextColor={COLORS.placeholder} autoCapitalize="none" />
              <Text style={styles.hint}>Ask your team admin for the Team ID from their Settings.</Text>
            </>
          )}

          <TouchableOpacity style={styles.btn} onPress={handleTeamSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>{mode === 'create' ? 'Create Team' : 'Join Team'}</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Select Active Event</Text>
        <Text style={styles.sub}>Choose the event you're attending to assign captured leads.</Text>

        {eventsLoading ? (
          <ActivityIndicator color={COLORS.primary} style={{ marginVertical: 24 }} />
        ) : events.length === 0 ? (
          <Text style={styles.emptyText}>No events yet. Create your first event below.</Text>
        ) : (
          events.map((ev) => (
            <TouchableOpacity
              key={ev.id}
              style={[styles.eventCard, activeEvent?.id === ev.id && styles.eventCardActive]}
              onPress={() => handleSelectEvent(ev)}
            >
              <Text style={[styles.eventName, activeEvent?.id === ev.id && styles.eventNameActive]}>{ev.name}</Text>
              <Text style={styles.eventCity}>{ev.city}</Text>
              {activeEvent?.id === ev.id && <Text style={styles.selectedBadge}>Selected</Text>}
            </TouchableOpacity>
          ))
        )}

        {showCreateEvent ? (
          <View style={styles.createBox}>
            <Text style={styles.label}>Event Name *</Text>
            <TextInput style={styles.input} value={eventName} onChangeText={setEventName} placeholder="BharatTech Expo 2026" placeholderTextColor={COLORS.placeholder} />
            <Text style={styles.label}>City</Text>
            <TextInput style={styles.input} value={eventCity} onChangeText={setEventCity} placeholder="Mumbai" placeholderTextColor={COLORS.placeholder} />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity style={[styles.btn, styles.btnOutline, { flex: 1 }]} onPress={() => setShowCreateEvent(false)}>
                <Text style={[styles.btnText, { color: COLORS.primary }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, { flex: 1 }]} onPress={handleCreateEvent} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Create</Text>}
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity style={[styles.btn, styles.btnOutline, { marginTop: 16 }]} onPress={() => setShowCreateEvent(true)}>
            <Text style={[styles.btnText, { color: COLORS.primary }]}>+ Create New Event</Text>
          </TouchableOpacity>
        )}

        {activeEvent && (
          <TouchableOpacity style={[styles.btn, { marginTop: 24 }]} onPress={() => {}}>
            <Text style={styles.btnText}>Continue to Capture →</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  container: { flexGrow: 1, padding: 24 },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.text, marginBottom: 8, marginTop: 40 },
  sub: { fontSize: 14, color: COLORS.muted, marginBottom: 28, lineHeight: 20 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.muted, marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text, backgroundColor: COLORS.inputBg,
  },
  hint: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  toggle: { flexDirection: 'row', borderRadius: 10, overflow: 'hidden', marginBottom: 4, borderWidth: 1, borderColor: COLORS.border },
  toggleBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: COLORS.inputBg },
  toggleActive: { backgroundColor: COLORS.primary },
  toggleText: { fontSize: 14, fontWeight: '600', color: COLORS.muted },
  toggleTextActive: { color: '#fff' },
  btn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginTop: 20 },
  btnOutline: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: COLORS.primary },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  eventCard: {
    borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12,
    padding: 16, marginBottom: 12, backgroundColor: COLORS.card,
  },
  eventCardActive: { borderColor: COLORS.primary, backgroundColor: '#EEF2FF' },
  eventName: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  eventNameActive: { color: COLORS.primary },
  eventCity: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  selectedBadge: {
    marginTop: 6, fontSize: 12, fontWeight: '700', color: COLORS.primary,
    backgroundColor: '#C7D2FE', paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 6, alignSelf: 'flex-start',
  },
  emptyText: { color: COLORS.muted, textAlign: 'center', marginVertical: 24, fontSize: 14 },
  createBox: { backgroundColor: COLORS.card, borderRadius: 12, padding: 16, marginTop: 16 },
});

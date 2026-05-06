import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useLeadStore } from '../store/useLeadStore';
import { useAuthStore } from '../store/useAuthStore';
import { useEventStore } from '../store/useEventStore';
import { COLORS } from '../components/theme';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const BUYING_TIMELINE = ['Now', '3 months', '6 months', 'Not sure'];
const BUDGET_RANGE = ['<5L', '5–20L', '20L+', 'Unknown'];
const FOLLOW_UP_PRIORITY = ['High', 'Medium', 'Low'];

export default function QualificationScreen() {
  const navigation = useNavigation<Nav>();
  const { draft, saveLead: saveLeadToStore, clearDraft } = useLeadStore();
  const { user, teamId } = useAuthStore();
  const { activeEvent } = useEventStore();

  const [timeline, setTimeline] = useState('');
  const [budget, setBudget] = useState('');
  const [currentSolution, setCurrentSolution] = useState('');
  const [isDecisionMaker, setIsDecisionMaker] = useState<boolean | null>(null);
  const [priority, setPriority] = useState('');
  const [saving, setSaving] = useState(false);

  if (!draft || !user || !teamId || !activeEvent) {
    navigation.navigate('Capture' as any);
    return null;
  }

  const handleSave = async () => {
    setSaving(true);
    try {
      const lead = saveLeadToStore({
        draft,
        qualification: {
          buying_timeline: timeline || undefined,
          budget_range: budget || undefined,
          current_solution: currentSolution.trim() || undefined,
          is_decision_maker: isDecisionMaker ?? undefined,
          follow_up_priority: priority || undefined,
        },
        teamId,
        eventId: activeEvent.id,
        repId: user.uid,
        repName: user.displayName ?? user.email ?? 'Rep',
      });

      clearDraft();

      Alert.alert(
        'Lead Saved!',
        `${lead.raw_name || 'New lead'} from ${lead.raw_company || 'Unknown'} saved locally. Will sync when online.`,
        [{ text: 'Capture Another', onPress: () => navigation.navigate('Capture' as any) },
         { text: 'View Leads', onPress: () => navigation.navigate('Leads' as any) }]
      );
    } catch (e: unknown) {
      Alert.alert('Error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>Qualify Lead</Text>
        <Text style={styles.sub}>5 quick questions to score this contact</Text>

        <Question label="1. Buying timeline?">
          <OptionGroup options={BUYING_TIMELINE} selected={timeline} onSelect={setTimeline} color={COLORS.primary} />
        </Question>

        <Question label="2. Budget range?">
          <OptionGroup options={BUDGET_RANGE} selected={budget} onSelect={setBudget} color={COLORS.accent} />
        </Question>

        <Question label="3. Current solution?">
          <TextInput
            style={styles.textInput}
            value={currentSolution}
            onChangeText={setCurrentSolution}
            placeholder="What are they using today?"
            placeholderTextColor={COLORS.placeholder}
            multiline
            numberOfLines={2}
          />
        </Question>

        <Question label="4. Decision maker?">
          <View style={styles.boolRow}>
            {(['Yes', 'No'] as const).map((opt) => {
              const val = opt === 'Yes';
              const active = isDecisionMaker === val;
              return (
                <TouchableOpacity
                  key={opt}
                  style={[styles.boolBtn, active && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]}
                  onPress={() => setIsDecisionMaker(val)}
                >
                  <Text style={[styles.boolText, active && { color: '#fff' }]}>{opt}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Question>

        <Question label="5. Follow-up priority?">
          <OptionGroup options={FOLLOW_UP_PRIORITY} selected={priority} onSelect={setPriority} color={COLORS.warning} />
        </Question>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>Save Lead</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.skipBtn} onPress={handleSave} disabled={saving}>
          <Text style={styles.skipBtnText}>Skip & Save Without Qualification</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Question({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={qStyles.container}>
      <Text style={qStyles.label}>{label}</Text>
      {children}
    </View>
  );
}

function OptionGroup({
  options, selected, onSelect, color,
}: {
  options: string[];
  selected: string;
  onSelect: (v: string) => void;
  color: string;
}) {
  return (
    <View style={qStyles.optionRow}>
      {options.map((opt) => {
        const active = selected === opt;
        return (
          <TouchableOpacity
            key={opt}
            style={[qStyles.option, active && { backgroundColor: color, borderColor: color }]}
            onPress={() => onSelect(active ? '' : opt)}
          >
            <Text style={[qStyles.optionText, active && { color: '#fff' }]}>{opt}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const qStyles = StyleSheet.create({
  container: { marginBottom: 24 },
  label: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 10 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.inputBg,
  },
  optionText: { fontSize: 14, fontWeight: '600', color: COLORS.text },
});

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 26, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  sub: { fontSize: 14, color: COLORS.muted, marginBottom: 28 },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.inputBg,
    textAlignVertical: 'top',
    minHeight: 60,
  },
  boolRow: { flexDirection: 'row', gap: 12 },
  boolBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    backgroundColor: COLORS.inputBg,
  },
  boolText: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  saveBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  skipBtn: { paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  skipBtnText: { color: COLORS.muted, fontSize: 14 },
});

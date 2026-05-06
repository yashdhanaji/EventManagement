import React, { useState } from 'react';
import {
  View, Text, TextInput, StyleSheet, ScrollView,
  TouchableOpacity, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useLeadStore } from '../store/useLeadStore';
import { COLORS } from '../components/theme';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const TAG_OPTIONS = ['Hot', 'Warm', 'Cold'] as const;
type Tag = (typeof TAG_OPTIONS)[number];

const TAG_COLORS: Record<Tag, string> = {
  Hot: COLORS.tagHot,
  Warm: COLORS.tagWarm,
  Cold: COLORS.tagCold,
};

export default function LeadDraftScreen() {
  const navigation = useNavigation<Nav>();
  const { draft, setDraft } = useLeadStore();

  const [name, setName] = useState(draft?.raw_name ?? '');
  const [company, setCompany] = useState(draft?.raw_company ?? '');
  const [email, setEmail] = useState(draft?.email ?? '');
  const [phone, setPhone] = useState(draft?.phone ?? '');
  const [jobTitle, setJobTitle] = useState(draft?.job_title ?? '');
  const [notes, setNotes] = useState(draft?.notes ?? '');
  const [tags, setTags] = useState<string[]>(draft?.tags ?? []);

  if (!draft) {
    navigation.replace('ScanHome' as any);
    return null;
  }

  const isAutoFilled = (original: string, current: string) =>
    original.length > 0 && current === original;

  const toggleTag = (tag: string) => {
    setTags((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]);
  };

  const handleNext = () => {
    setDraft({
      ...draft,
      raw_name: name.trim(),
      raw_company: company.trim(),
      email: email.trim(),
      phone: phone.trim(),
      job_title: jobTitle.trim(),
      notes: notes.trim(),
      tags,
    });
    navigation.navigate('Qualification');
  };

  const sourceLabel: Record<string, string> = {
    badge_scan: 'Badge Scan',
    card_scan: 'Business Card',
    manual: 'Manual Entry',
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.sourceRow}>
          <Text style={styles.sourceLabel}>
            {sourceLabel[draft.source_type] ?? 'New Lead'}
          </Text>
          {draft.source_type !== 'manual' && (
            <Text style={styles.autoNote}>⚡ Fields auto-filled — review before saving</Text>
          )}
        </View>

        <Field
          label="Full Name *"
          value={name}
          onChangeText={setName}
          placeholder="Rahul Sharma"
          autoFilled={isAutoFilled(draft.raw_name, name)}
        />
        <Field
          label="Company"
          value={company}
          onChangeText={setCompany}
          placeholder="Acme Pvt. Ltd."
          autoFilled={isAutoFilled(draft.raw_company, company)}
        />
        <Field
          label="Job Title"
          value={jobTitle}
          onChangeText={setJobTitle}
          placeholder="VP Sales"
          autoFilled={isAutoFilled(draft.job_title, jobTitle)}
        />
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="rahul@acme.com"
          keyboardType="email-address"
          autoFilled={isAutoFilled(draft.email, email)}
        />
        <Field
          label="Phone"
          value={phone}
          onChangeText={setPhone}
          placeholder="+91 98765 43210"
          keyboardType="phone-pad"
          autoFilled={isAutoFilled(draft.phone, phone)}
        />

        <Text style={styles.label}>Notes</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Add notes about this lead..."
          placeholderTextColor={COLORS.placeholder}
          multiline
          numberOfLines={3}
        />

        <Text style={styles.label}>Tags</Text>
        <View style={styles.tagRow}>
          {TAG_OPTIONS.map((tag) => (
            <TouchableOpacity
              key={tag}
              style={[
                styles.tagBtn,
                { borderColor: TAG_COLORS[tag] },
                tags.includes(tag) && { backgroundColor: TAG_COLORS[tag] },
              ]}
              onPress={() => toggleTag(tag)}
            >
              <Text style={[styles.tagText, { color: tags.includes(tag) ? '#fff' : TAG_COLORS[tag] }]}>
                {tag}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
          <Text style={styles.nextBtnText}>Next: Qualify Lead →</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({
  label, value, onChangeText, placeholder, keyboardType, autoFilled,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoFilled?: boolean;
}) {
  return (
    <>
      <View style={fieldStyles.labelRow}>
        <Text style={fieldStyles.label}>{label}</Text>
        {autoFilled && <Text style={fieldStyles.autoTag}>Auto-filled</Text>}
      </View>
      <TextInput
        style={[fieldStyles.input, autoFilled && fieldStyles.autoFilled]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.placeholder}
        keyboardType={keyboardType ?? 'default'}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </>
  );
}

const fieldStyles = StyleSheet.create({
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6, marginTop: 14 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.muted },
  autoTag: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.accent,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.inputBg,
  },
  autoFilled: { borderColor: COLORS.accent, backgroundColor: '#F0FDF4' },
});

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 20, paddingBottom: 40 },
  sourceRow: { marginBottom: 8 },
  sourceLabel: { fontSize: 12, fontWeight: '700', color: COLORS.primary, textTransform: 'uppercase', letterSpacing: 0.8 },
  autoNote: { fontSize: 12, color: COLORS.accent, marginTop: 2 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.muted, marginBottom: 6, marginTop: 14 },
  input: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: COLORS.text, backgroundColor: COLORS.inputBg,
  },
  multiline: { height: 80, textAlignVertical: 'top' },
  tagRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  tagBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 2,
  },
  tagText: { fontWeight: '700', fontSize: 14 },
  nextBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 32,
  },
  nextBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEventStore } from '../store/useEventStore';
import { COLORS } from '../components/theme';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const CAPTURE_CARDS = [
  {
    icon: '🔍',
    title: 'Scan Badge',
    subtitle: 'QR code or barcode on conference badge',
    screen: 'BadgeScan' as const,
    color: COLORS.primary,
    bg: '#EEF2FF',
  },
  {
    icon: '📇',
    title: 'Scan Business Card',
    subtitle: 'Photograph a card — AI extracts contact info',
    screen: 'CardScan' as const,
    color: COLORS.accent,
    bg: '#D1FAE5',
  },
  {
    icon: '✏️',
    title: 'Enter Manually',
    subtitle: 'Type lead details by hand',
    screen: 'ManualEntry' as const,
    color: COLORS.warning,
    bg: '#FEF3C7',
  },
];

export default function ScanHomeScreen() {
  const navigation = useNavigation<Nav>();
  const { activeEvent } = useEventStore();

  const handlePress = (screen: 'BadgeScan' | 'CardScan' | 'ManualEntry') => {
    if (!activeEvent) {
      Alert.alert('No Event Selected', 'Please select an active event first.', [
        { text: 'OK' },
      ]);
      return;
    }
    navigation.navigate(screen);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Capture Lead</Text>
        {activeEvent ? (
          <View style={styles.eventBadge}>
            <Text style={styles.eventBadgeText}>📍 {activeEvent.name}</Text>
          </View>
        ) : (
          <Text style={styles.noEvent}>No event selected</Text>
        )}
      </View>

      <View style={styles.cards}>
        {CAPTURE_CARDS.map((card) => (
          <TouchableOpacity
            key={card.screen}
            style={[styles.card, { backgroundColor: card.bg, borderColor: card.color + '33' }]}
            onPress={() => handlePress(card.screen)}
            activeOpacity={0.75}
          >
            <Text style={styles.cardIcon}>{card.icon}</Text>
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, { color: card.color }]}>{card.title}</Text>
              <Text style={styles.cardSub}>{card.subtitle}</Text>
            </View>
            <Text style={[styles.chevron, { color: card.color }]}>›</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.tip}>
        Tip: Badge scan works offline. Card scan requires internet for OCR.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingHorizontal: 20 },
  header: { paddingTop: 20, marginBottom: 32 },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  eventBadge: {
    backgroundColor: '#EEF2FF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  eventBadgeText: { color: COLORS.primary, fontWeight: '600', fontSize: 13 },
  noEvent: { color: COLORS.danger, fontSize: 13, fontWeight: '600' },
  cards: { gap: 16 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardIcon: { fontSize: 36, marginRight: 16 },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  cardSub: { fontSize: 13, color: COLORS.muted, lineHeight: 18 },
  chevron: { fontSize: 28, fontWeight: '300' },
  tip: {
    marginTop: 40,
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.muted,
    lineHeight: 18,
  },
});

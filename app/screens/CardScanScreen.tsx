import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert,
} from 'react-native';
import { Camera, CameraView, CameraType } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useLeadStore } from '../store/useLeadStore';
import { extractFromBusinessCard } from '../services/ocr.service';
import { COLORS } from '../components/theme';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function CardScanScreen() {
  const navigation = useNavigation<Nav>();
  const setDraft = useLeadStore((s) => s.setDraft);
  const cameraRef = useRef<CameraView>(null);

  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
  }, []);

  const handleCapture = async () => {
    if (!cameraRef.current || processing) return;
    setProcessing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.7 });
      const base64 = photo?.base64 ?? '';
      let result = { raw_name: '', raw_company: '', email: '', phone: '', job_title: '' };
      if (base64) {
        result = await extractFromBusinessCard(base64);
      }
      setDraft({
        ...result,
        source_type: 'card_scan',
        raw_scan_data: '',
        notes: '',
        tags: [],
      });
      navigation.replace('LeadDraft');
    } catch (e) {
      Alert.alert('Error', 'Failed to process card. Continuing to manual entry.');
      setDraft({ raw_name: '', raw_company: '', email: '', phone: '', job_title: '', source_type: 'card_scan', raw_scan_data: '', notes: '', tags: [] });
      navigation.replace('LeadDraft');
    } finally {
      setProcessing(false);
    }
  };

  if (hasPermission === null) {
    return <View style={styles.center}><ActivityIndicator color={COLORS.primary} /></View>;
  }

  if (hasPermission === false) {
    return (
      <View style={styles.center}>
        <Text style={styles.msgTitle}>Camera Permission Denied</Text>
        <Text style={styles.msg}>You can still enter leads manually.</Text>
        <TouchableOpacity style={styles.btn} onPress={() => navigation.replace('ManualEntry')}>
          <Text style={styles.btnText}>Enter Manually Instead</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFillObject} facing="back" />

      <View style={styles.overlay}>
        <View style={styles.cardFrame} />
        <Text style={styles.hint}>Position business card within the frame</Text>
      </View>

      {processing ? (
        <View style={styles.processingOverlay}>
          <ActivityIndicator color="#fff" size="large" />
          <Text style={styles.processingText}>Extracting contact info...</Text>
        </View>
      ) : (
        <TouchableOpacity style={styles.captureBtn} onPress={handleCapture}>
          <View style={styles.captureBtnInner} />
        </TouchableOpacity>
      )}

      <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.closeBtnText}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { flex: 1, backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center', padding: 32 },
  msg: { fontSize: 14, color: COLORS.muted, textAlign: 'center', marginTop: 8 },
  msgTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  btn: { backgroundColor: COLORS.primary, borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12, marginTop: 24 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 120,
  },
  cardFrame: {
    width: 320,
    height: 200,
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  hint: {
    color: '#fff',
    fontSize: 13,
    marginTop: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  captureBtn: {
    position: 'absolute',
    bottom: 50,
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureBtnInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
  },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  processingText: { color: '#fff', marginTop: 16, fontSize: 16, fontWeight: '600' },
  closeBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: { color: '#fff', fontSize: 18 },
});

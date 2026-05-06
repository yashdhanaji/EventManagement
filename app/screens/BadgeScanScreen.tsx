import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Camera, CameraView } from 'expo-camera';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useLeadStore } from '../store/useLeadStore';
import { COLORS } from '../components/theme';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function BadgeScanScreen() {
  const navigation = useNavigation<Nav>();
  const setDraft = useLeadStore((s) => s.setDraft);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
  }, []);

  const handleBarCodeScanned = ({ data }: { type: string; data: string }) => {
    if (scanned) return;
    setScanned(true);
    const draft = parseBadgeData(data);
    setDraft({ ...draft, source_type: 'badge_scan', raw_scan_data: data, notes: '', tags: [] });
    navigation.replace('LeadDraft');
  };

  if (hasPermission === null) {
    return <View style={styles.center}><Text style={styles.msg}>Requesting camera access...</Text></View>;
  }

  if (hasPermission === false) {
    return (
      <View style={styles.center}>
        <Text style={styles.msgTitle}>Camera Permission Denied</Text>
        <Text style={styles.msg}>You can still capture leads manually.</Text>
        <TouchableOpacity style={styles.btn} onPress={() => navigation.replace('ManualEntry')}>
          <Text style={styles.btnText}>Enter Manually Instead</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        barcodeScannerSettings={{ barcodeTypes: ['qr', 'code128', 'code39', 'ean13', 'datamatrix'] }}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
      />
      <View style={styles.overlay}>
        <View style={styles.scanArea} />
        <Text style={styles.hint}>Point camera at badge QR code or barcode</Text>
        {scanned && (
          <TouchableOpacity style={styles.rescan} onPress={() => setScanned(false)}>
            <Text style={styles.rescanText}>Tap to Scan Again</Text>
          </TouchableOpacity>
        )}
      </View>
      <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
        <Text style={styles.closeBtnText}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

function parseBadgeData(raw: string): {
  raw_name: string; raw_company: string; email: string; phone: string; job_title: string;
} {
  const result = { raw_name: '', raw_company: '', email: '', phone: '', job_title: '' };
  try {
    // Try vCard format
    if (raw.startsWith('BEGIN:VCARD')) {
      const lines = raw.split(/\r?\n/);
      for (const line of lines) {
        if (line.startsWith('FN:')) result.raw_name = line.slice(3).trim();
        else if (line.startsWith('ORG:')) result.raw_company = line.slice(4).trim();
        else if (line.startsWith('TITLE:')) result.job_title = line.slice(6).trim();
        else if (line.startsWith('EMAIL')) result.email = line.split(':')[1]?.trim() ?? '';
        else if (line.startsWith('TEL')) result.phone = line.split(':')[1]?.trim() ?? '';
      }
      return result;
    }
    // Try JSON badge format
    const parsed = JSON.parse(raw);
    return {
      raw_name: parsed.name ?? parsed.full_name ?? '',
      raw_company: parsed.company ?? parsed.org ?? '',
      email: parsed.email ?? '',
      phone: parsed.phone ?? parsed.mobile ?? '',
      job_title: parsed.title ?? parsed.job_title ?? '',
    };
  } catch {
    // Plain text — treat whole string as name
    result.raw_name = raw.slice(0, 80);
    return result;
  }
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
  },
  scanArea: {
    width: 260,
    height: 260,
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 16,
    backgroundColor: 'transparent',
  },
  hint: {
    color: '#fff',
    fontSize: 14,
    marginTop: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  rescan: {
    marginTop: 16,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
  },
  rescanText: { color: '#fff', fontWeight: '700' },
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

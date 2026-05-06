import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useLeadStore } from '../store/useLeadStore';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function ManualEntryScreen() {
  const navigation = useNavigation<Nav>();
  const setDraft = useLeadStore((s) => s.setDraft);

  React.useEffect(() => {
    setDraft({
      raw_name: '',
      raw_company: '',
      email: '',
      phone: '',
      job_title: '',
      source_type: 'manual',
      raw_scan_data: '',
      notes: '',
      tags: [],
    });
    navigation.replace('LeadDraft');
  }, []);

  return null;
}

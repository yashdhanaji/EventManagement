import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';

import { useAuthStore } from '../store/useAuthStore';
import { useEventStore } from '../store/useEventStore';
import { initDB } from '../services/db.service';

import LoginScreen from '../screens/LoginScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import ScanHomeScreen from '../screens/ScanHomeScreen';
import BadgeScanScreen from '../screens/BadgeScanScreen';
import CardScanScreen from '../screens/CardScanScreen';
import ManualEntryScreen from '../screens/ManualEntryScreen';
import LeadDraftScreen from '../screens/LeadDraftScreen';
import QualificationScreen from '../screens/QualificationScreen';
import MyLeadsScreen from '../screens/MyLeadsScreen';
import LeadDetailScreen from '../screens/LeadDetailScreen';
import DashboardScreen from '../screens/DashboardScreen';

import { COLORS } from '../components/theme';
import type { RootStackParamList, MainTabParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.bg },
        headerTitleStyle: { fontWeight: '700', color: COLORS.text },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: {
          backgroundColor: COLORS.card,
          borderTopColor: COLORS.border,
          paddingTop: 4,
          height: 60,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
      }}
    >
      <Tab.Screen
        name="Capture"
        component={ScanHomeScreen}
        options={{
          title: 'Capture',
          tabBarIcon: ({ color }) => <TabIcon icon="📸" color={color} />,
          headerTitle: 'Capture Lead',
        }}
      />
      <Tab.Screen
        name="Leads"
        component={MyLeadsScreen}
        options={{
          title: 'My Leads',
          tabBarIcon: ({ color }) => <TabIcon icon="📋" color={color} />,
          headerTitle: 'My Leads',
        }}
      />
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => <TabIcon icon="📊" color={color} />,
          headerTitle: 'Team Dashboard',
        }}
      />
    </Tab.Navigator>
  );
}

function TabIcon({ icon, color }: { icon: string; color: string }) {
  return <Text style={{ fontSize: 22 }}>{icon}</Text>;
}

export default function AppNavigator() {
  const { user, teamId, loading, initialize } = useAuthStore();
  const { activeEvent } = useEventStore();

  useEffect(() => {
    initDB();
    const unsub = initialize();
    return unsub;
  }, []);

  if (loading) {
    return (
      <View style={styles.splash}>
        <Text style={styles.splashTitle}>LeadCapture</Text>
        <ActivityIndicator color={COLORS.primary} size="large" style={{ marginTop: 24 }} />
      </View>
    );
  }

  const needsOnboarding = user && (!teamId || !activeEvent);

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.bg },
          headerTitleStyle: { fontWeight: '700', color: COLORS.text },
          headerBackVisible: true,
          headerTintColor: COLORS.primary,
        }}
      >
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        ) : needsOnboarding ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen name="BadgeScan" component={BadgeScanScreen} options={{ headerShown: false }} />
            <Stack.Screen name="CardScan" component={CardScanScreen} options={{ headerShown: false }} />
            <Stack.Screen name="ManualEntry" component={ManualEntryScreen} options={{ headerShown: false }} />
            <Stack.Screen name="LeadDraft" component={LeadDraftScreen} options={{ title: 'Review Lead', headerBackVisible: false }} />
            <Stack.Screen name="Qualification" component={QualificationScreen} options={{ title: 'Qualify Lead' }} />
            <Stack.Screen name="LeadDetail" component={LeadDetailScreen} options={{ title: 'Lead Details' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.bg },
  splashTitle: { fontSize: 36, fontWeight: '800', color: COLORS.primary },
});

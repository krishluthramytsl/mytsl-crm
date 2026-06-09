import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import DashboardScreen  from '../screens/DashboardScreen';
import LeadsScreen      from '../screens/LeadsScreen';
import LeadDetailScreen from '../screens/LeadDetailScreen';
import TasksScreen      from '../screens/TasksScreen';
import PipelineScreen   from '../screens/PipelineScreen';
import SettingsScreen   from '../screens/SettingsScreen';

const Tab   = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const HEADER_OPTS = {
  headerStyle: { backgroundColor: '#fff' } as any,
  headerTintColor: '#6366f1',
  headerTitleStyle: { fontWeight: '700' as const, color: '#111827' },
};

function LeadsStack() {
  return (
    <Stack.Navigator screenOptions={HEADER_OPTS}>
      <Stack.Screen name="LeadsList"  component={LeadsScreen}      options={{ title: 'Leads' }} />
      <Stack.Screen name="LeadDetail" component={LeadDetailScreen} options={({ route }) => ({ title: (route.params as any)?.name ?? 'Lead' })} />
    </Stack.Navigator>
  );
}

const TAB_ICONS: Record<string, string> = {
  Dashboard: '📊', Leads: '👥', Tasks: '✅', Pipeline: '🔄', Settings: '⚙️',
};

export default function AppNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: () => <Text style={{ fontSize: 20 }}>{TAB_ICONS[route.name] ?? '•'}</Text>,
        tabBarActiveTintColor: '#6366f1',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: { paddingBottom: 6, paddingTop: 4, height: 62, borderTopColor: '#f3f4f6' },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerStyle: { backgroundColor: '#fff' },
        headerTitleStyle: { fontWeight: '700', color: '#111827', fontSize: 18 },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Leads"     component={LeadsStack}      options={{ headerShown: false }} />
      <Tab.Screen name="Tasks"     component={TasksScreen} />
      <Tab.Screen name="Pipeline"  component={PipelineScreen} />
      <Tab.Screen name="Settings"  component={SettingsScreen} />
    </Tab.Navigator>
  );
}

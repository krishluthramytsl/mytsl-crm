import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../api/client';

export default function SettingsScreen() {
  const { user, logout } = useAuth();

  function handleLogout() {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: logout },
    ]);
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      <View style={s.profileCard}>
        <View style={s.avatar}>
          <Text style={s.avatarText}>{user?.name?.charAt(0)?.toUpperCase()}</Text>
        </View>
        <View>
          <Text style={s.name}>{user?.name}</Text>
          <Text style={s.email}>{user?.email}</Text>
          <View style={s.badge}>
            <Text style={s.badgeText}>{user?.role?.replace('_', ' ')}</Text>
          </View>
        </View>
      </View>

      <View style={s.section}>
        <Text style={s.sectionTitle}>App info</Text>
        <View style={s.row}>
          <Text style={s.rowLabel}>API endpoint</Text>
          <Text style={s.rowValue} numberOfLines={1}>{API_BASE}</Text>
        </View>
        <View style={s.row}>
          <Text style={s.rowLabel}>Version</Text>
          <Text style={s.rowValue}>1.0.0</Text>
        </View>
      </View>

      <TouchableOpacity style={s.logoutBtn} onPress={handleLogout}>
        <Text style={s.logoutText}>Sign out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#f8fafc' },
  content:      { padding: 20, paddingBottom: 40 },
  profileCard:  { backgroundColor: '#fff', borderRadius: 16, padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 20, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10, elevation: 3 },
  avatar:       { width: 56, height: 56, borderRadius: 28, backgroundColor: '#6366f120', alignItems: 'center', justifyContent: 'center' },
  avatarText:   { fontSize: 22, fontWeight: '700', color: '#6366f1' },
  name:         { fontSize: 17, fontWeight: '700', color: '#111827' },
  email:        { fontSize: 13, color: '#6b7280', marginTop: 2 },
  badge:        { marginTop: 6, backgroundColor: '#6366f115', borderRadius: 4, paddingHorizontal: 7, paddingVertical: 2, alignSelf: 'flex-start' },
  badgeText:    { fontSize: 10, fontWeight: '600', color: '#6366f1', textTransform: 'capitalize' },
  section:      { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 },
  row:          { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  rowLabel:     { fontSize: 14, color: '#374151' },
  rowValue:     { fontSize: 13, color: '#9ca3af', maxWidth: '55%', textAlign: 'right' },
  logoutBtn:    { backgroundColor: '#fff', borderRadius: 12, padding: 16, alignItems: 'center', borderWidth: 1, borderColor: '#fecaca' },
  logoutText:   { fontSize: 15, fontWeight: '600', color: '#ef4444' },
});

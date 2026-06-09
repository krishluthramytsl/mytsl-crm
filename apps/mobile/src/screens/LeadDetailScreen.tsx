import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, RefreshControl, Linking } from 'react-native';
import { useRoute } from '@react-navigation/native';
import client from '../api/client';

interface Lead {
  id: string; firstName: string; lastName: string; email?: string; phone?: string;
  company?: string; title?: string; status: string; score: number; source: string;
  notes?: string; location?: string; createdAt: string;
  activities: { id: string; subject: string; body?: string; createdAt: string; type: string; user?: { name: string } }[];
  tasks: { id: string; title: string; isCompleted: boolean; priority: string; dueDate?: string }[];
  deals: { id: string; title: string; value: string; currency: string; stage: string }[];
}

const STATUS_COLORS: Record<string, string> = {
  new: '#6366f1', contacted: '#f59e0b', qualified: '#10b981', proposal: '#3b82f6', won: '#22c55e', lost: '#ef4444',
};
const PRIORITY_COLORS: Record<string, string> = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e' };

type Tab = 'activities' | 'tasks' | 'deals';

export default function LeadDetailScreen() {
  const route = useRoute<any>();
  const { id } = route.params as { id: string };
  const [lead,      setLead]      = useState<Lead | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [refreshing,setRefreshing]= useState(false);
  const [tab,       setTab]       = useState<Tab>('activities');

  async function load() {
    try {
      const { data } = await client.get(`/leads/${id}`);
      setLead(data);
    } catch {} finally { setLoading(false); setRefreshing(false); }
  }

  useEffect(() => { load(); }, [id]);

  async function completeTask(taskId: string) {
    await client.put(`/tasks/${taskId}/complete`);
    setLead(prev => prev ? {
      ...prev, tasks: prev.tasks.map(t => t.id === taskId ? { ...t, isCompleted: true } : t)
    } : prev);
  }

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color="#6366f1" /></View>;
  if (!lead)   return <View style={s.center}><Text style={s.empty}>Lead not found</Text></View>;

  const statusColor = STATUS_COLORS[lead.status] ?? '#6b7280';

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}>

      {/* Header */}
      <View style={s.header}>
        <View style={[s.avatar, { backgroundColor: statusColor + '20' }]}>
          <Text style={[s.avatarText, { color: statusColor }]}>{lead.firstName.charAt(0)}{lead.lastName.charAt(0)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.name}>{lead.firstName} {lead.lastName}</Text>
          {lead.title && lead.company && <Text style={s.role}>{lead.title} at {lead.company}</Text>}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
            <View style={[s.badge, { backgroundColor: statusColor + '15' }]}>
              <Text style={[s.badgeText, { color: statusColor }]}>{lead.status}</Text>
            </View>
            <View style={[s.badge, { backgroundColor: lead.score >= 70 ? '#22c55e20' : '#f59e0b20' }]}>
              <Text style={[s.badgeText, { color: lead.score >= 70 ? '#22c55e' : '#f59e0b' }]}>Score {lead.score}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Contact info */}
      <View style={s.card}>
        {lead.email && (
          <TouchableOpacity style={s.infoRow} onPress={() => Linking.openURL(`mailto:${lead.email}`)}>
            <Text style={s.infoIcon}>✉️</Text>
            <Text style={[s.infoValue, { color: '#6366f1' }]}>{lead.email}</Text>
          </TouchableOpacity>
        )}
        {lead.phone && (
          <TouchableOpacity style={s.infoRow} onPress={() => Linking.openURL(`tel:${lead.phone}`)}>
            <Text style={s.infoIcon}>📞</Text>
            <Text style={[s.infoValue, { color: '#6366f1' }]}>{lead.phone}</Text>
          </TouchableOpacity>
        )}
        {lead.company && (
          <View style={s.infoRow}>
            <Text style={s.infoIcon}>🏢</Text>
            <Text style={s.infoValue}>{lead.company}</Text>
          </View>
        )}
        {lead.location && (
          <View style={s.infoRow}>
            <Text style={s.infoIcon}>📍</Text>
            <Text style={s.infoValue}>{lead.location}</Text>
          </View>
        )}
      </View>

      {lead.notes && (
        <View style={s.card}>
          <Text style={s.sectionTitle}>Notes</Text>
          <Text style={s.notesText}>{lead.notes}</Text>
        </View>
      )}

      {/* Tabs */}
      <View style={s.tabs}>
        {(['activities', 'tasks', 'deals'] as Tab[]).map(t => (
          <TouchableOpacity key={t} style={[s.tab, tab === t && s.tabActive]} onPress={() => setTab(t)}>
            <Text style={[s.tabText, tab === t && s.tabTextActive]}>{t.charAt(0).toUpperCase() + t.slice(1)}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'activities' && (
        <View style={s.card}>
          {lead.activities.length === 0
            ? <Text style={s.empty}>No activities yet</Text>
            : lead.activities.map(a => (
              <View key={a.id} style={s.actRow}>
                <View style={s.actDot} />
                <View style={{ flex: 1 }}>
                  <Text style={s.actSubject}>{a.subject}</Text>
                  {a.body && <Text style={s.actBody} numberOfLines={2}>{a.body}</Text>}
                  <Text style={s.actMeta}>{a.user?.name} · {new Date(a.createdAt).toLocaleDateString()}</Text>
                </View>
              </View>
            ))
          }
        </View>
      )}

      {tab === 'tasks' && (
        <View style={s.card}>
          {lead.tasks.length === 0
            ? <Text style={s.empty}>No tasks yet</Text>
            : lead.tasks.map(t => (
              <TouchableOpacity key={t.id} style={s.taskRow} onPress={() => !t.isCompleted && completeTask(t.id)} activeOpacity={0.7}>
                <Text style={{ fontSize: 18, marginRight: 10 }}>{t.isCompleted ? '✅' : '⭕'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[s.taskTitle, t.isCompleted && { textDecorationLine: 'line-through', color: '#9ca3af' }]}>{t.title}</Text>
                  {t.dueDate && <Text style={s.taskDue}>Due {new Date(t.dueDate).toLocaleDateString()}</Text>}
                </View>
                <View style={[s.badge, { backgroundColor: PRIORITY_COLORS[t.priority] + '20' }]}>
                  <Text style={[s.badgeText, { color: PRIORITY_COLORS[t.priority] }]}>{t.priority}</Text>
                </View>
              </TouchableOpacity>
            ))
          }
        </View>
      )}

      {tab === 'deals' && (
        <View style={s.card}>
          {lead.deals.length === 0
            ? <Text style={s.empty}>No deals yet</Text>
            : lead.deals.map(d => (
              <View key={d.id} style={s.dealRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.dealTitle}>{d.title}</Text>
                  <Text style={s.dealStage}>{d.stage.replace('_', ' ')}</Text>
                </View>
                <Text style={s.dealValue}>{d.currency} {Number(d.value).toLocaleString()}</Text>
              </View>
            ))
          }
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container:     { flex: 1, backgroundColor: '#f8fafc' },
  content:       { padding: 16, paddingBottom: 40 },
  center:        { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header:        { flexDirection: 'row', gap: 14, alignItems: 'flex-start', backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  avatar:        { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText:    { fontSize: 18, fontWeight: '700' },
  name:          { fontSize: 18, fontWeight: '700', color: '#111827' },
  role:          { fontSize: 12, color: '#6b7280', marginTop: 2 },
  badge:         { borderRadius: 4, paddingHorizontal: 7, paddingVertical: 3 },
  badgeText:     { fontSize: 10, fontWeight: '600', textTransform: 'capitalize' },
  card:          { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  sectionTitle:  { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 8 },
  infoRow:       { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  infoIcon:      { fontSize: 16, width: 22 },
  infoValue:     { fontSize: 14, color: '#374151', flex: 1 },
  notesText:     { fontSize: 13, color: '#6b7280', lineHeight: 20 },
  tabs:          { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 4, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1 },
  tab:           { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 8 },
  tabActive:     { backgroundColor: '#6366f1' },
  tabText:       { fontSize: 13, fontWeight: '600', color: '#6b7280' },
  tabTextActive: { color: '#fff' },
  actRow:        { flexDirection: 'row', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  actDot:        { width: 8, height: 8, borderRadius: 4, backgroundColor: '#6366f1', marginTop: 4, flexShrink: 0 },
  actSubject:    { fontSize: 13, fontWeight: '500', color: '#111827' },
  actBody:       { fontSize: 12, color: '#6b7280', marginTop: 2 },
  actMeta:       { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  taskRow:       { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  taskTitle:     { fontSize: 14, fontWeight: '500', color: '#111827' },
  taskDue:       { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  dealRow:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  dealTitle:     { fontSize: 14, fontWeight: '500', color: '#111827' },
  dealStage:     { fontSize: 11, color: '#9ca3af', marginTop: 2, textTransform: 'capitalize' },
  dealValue:     { fontSize: 14, fontWeight: '700', color: '#6366f1' },
  empty:         { textAlign: 'center', color: '#9ca3af', paddingVertical: 16, fontSize: 13 },
});

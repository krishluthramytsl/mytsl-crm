import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';

interface Metrics {
  totalLeads: number; pipelineValue: number; leadsAddedThisWeek: number; tasksDueToday: number;
  topSources: { source: string; count: number }[];
  recentActivities: { id: string; subject: string; body?: string; createdAt: string; lead?: { firstName: string; lastName: string } }[];
}

function StatCard({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <View style={[s.statCard, { borderLeftColor: color, borderLeftWidth: 3 }]}>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const [metrics,    setMetrics]    = useState<Metrics | null>(null);
  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load(silent = false) {
    if (!silent) setLoading(true);
    try {
      const { data } = await client.get('/dashboard');
      setMetrics(data);
    } catch {} finally {
      setLoading(false); setRefreshing(false);
    }
  }

  useEffect(() => { load(); }, []);

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color="#6366f1" /></View>;

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(true); }} />}>

      <View style={s.header}>
        <Text style={s.greeting}>Good morning, {user?.name?.split(' ')[0]} 👋</Text>
        <Text style={s.subtitle}>Here's what's happening today</Text>
      </View>

      <View style={s.statsGrid}>
        <StatCard label="Total Leads"    value={metrics?.totalLeads ?? 0}                          color="#6366f1" />
        <StatCard label="Pipeline Value" value={`₹${((metrics?.pipelineValue ?? 0)/1000).toFixed(0)}K`} color="#10b981" />
        <StatCard label="Added This Week" value={metrics?.leadsAddedThisWeek ?? 0}                  color="#f59e0b" />
        <StatCard label="Tasks Due Today" value={metrics?.tasksDueToday ?? 0}                       color="#ef4444" />
      </View>

      {(metrics?.topSources?.length ?? 0) > 0 && (
        <View style={s.section}>
          <Text style={s.sectionTitle}>Top lead sources</Text>
          {metrics!.topSources.slice(0, 4).map(src => (
            <View key={src.source} style={s.sourceRow}>
              <Text style={s.sourceLabel}>{src.source.replace('_', ' ')}</Text>
              <Text style={s.sourceCount}>{src.count}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={s.section}>
        <Text style={s.sectionTitle}>Recent activity</Text>
        {(metrics?.recentActivities ?? []).slice(0, 6).map(a => (
          <View key={a.id} style={s.activityItem}>
            <View style={s.activityDot} />
            <View style={{ flex: 1 }}>
              <Text style={s.activitySubject}>{a.subject}</Text>
              {a.lead && <Text style={s.activityMeta}>{a.lead.firstName} {a.lead.lastName}</Text>}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#f8fafc' },
  content:        { padding: 16, paddingBottom: 32 },
  center:         { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header:         { marginBottom: 20 },
  greeting:       { fontSize: 22, fontWeight: '700', color: '#111827' },
  subtitle:       { fontSize: 13, color: '#6b7280', marginTop: 2 },
  statsGrid:      { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  statCard:       { flex: 1, minWidth: '45%', backgroundColor: '#fff', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  statValue:      { fontSize: 24, fontWeight: '700', color: '#111827', marginBottom: 4 },
  statLabel:      { fontSize: 12, color: '#6b7280' },
  section:        { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  sectionTitle:   { fontSize: 14, fontWeight: '600', color: '#111827', marginBottom: 12 },
  sourceRow:      { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  sourceLabel:    { fontSize: 13, color: '#374151', textTransform: 'capitalize' },
  sourceCount:    { fontSize: 13, fontWeight: '600', color: '#6366f1' },
  activityItem:   { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  activityDot:    { width: 8, height: 8, borderRadius: 4, backgroundColor: '#6366f1', marginTop: 5, flexShrink: 0 },
  activitySubject:{ fontSize: 13, fontWeight: '500', color: '#111827' },
  activityMeta:   { fontSize: 11, color: '#9ca3af', marginTop: 2 },
});

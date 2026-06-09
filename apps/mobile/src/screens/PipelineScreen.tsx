import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import client from '../api/client';

interface Deal {
  id: string; title: string; value: string; currency: string; stage: string; probability: number;
  lead?: { firstName: string; lastName: string; company?: string };
}

const STAGES = [
  { key: 'discovery',   label: 'Discovery',    color: '#6366f1' },
  { key: 'proposal',    label: 'Proposal',     color: '#f59e0b' },
  { key: 'negotiation', label: 'Negotiation',  color: '#8b5cf6' },
  { key: 'closed_won',  label: 'Closed Won',   color: '#22c55e' },
  { key: 'closed_lost', label: 'Closed Lost',  color: '#ef4444' },
];

function DealCard({ deal }: { deal: Deal }) {
  const stage = STAGES.find(s => s.key === deal.stage);
  return (
    <View style={[s.card, { borderLeftColor: stage?.color ?? '#e5e7eb', borderLeftWidth: 3 }]}>
      <Text style={s.dealTitle} numberOfLines={1}>{deal.title}</Text>
      {deal.lead && <Text style={s.leadName} numberOfLines={1}>{deal.lead.firstName} {deal.lead.lastName}{deal.lead.company ? ` · ${deal.lead.company}` : ''}</Text>}
      <View style={s.dealMeta}>
        <Text style={[s.dealValue, { color: stage?.color }]}>
          {deal.currency} {Number(deal.value).toLocaleString()}
        </Text>
        <Text style={s.dealProb}>{deal.probability}%</Text>
      </View>
    </View>
  );
}

export default function PipelineScreen() {
  const [deals,     setDeals]     = useState<Deal[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [refreshing,setRefreshing]= useState(false);

  async function load(silent = false) {
    if (!silent) setLoading(true);
    try {
      const { data } = await client.get('/deals');
      setDeals(data);
    } catch {} finally { setLoading(false); setRefreshing(false); }
  }

  useEffect(() => { load(); }, []);

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color="#6366f1" /></View>;

  const totalPipeline = deals
    .filter(d => !['closed_won','closed_lost'].includes(d.stage))
    .reduce((sum, d) => sum + Number(d.value ?? 0), 0);

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(true); }} />}>

      <View style={s.summary}>
        <Text style={s.summaryLabel}>Pipeline Value</Text>
        <Text style={s.summaryValue}>₹{(totalPipeline / 1000).toFixed(0)}K</Text>
        <Text style={s.summaryCount}>{deals.filter(d => !['closed_won','closed_lost'].includes(d.stage)).length} active deals</Text>
      </View>

      {STAGES.map(stage => {
        const stageDeals = deals.filter(d => d.stage === stage.key);
        return (
          <View key={stage.key} style={s.column}>
            <View style={[s.stageHeader, { borderLeftColor: stage.color, borderLeftWidth: 3 }]}>
              <Text style={[s.stageTitle, { color: stage.color }]}>{stage.label}</Text>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Text style={s.stageCount}>{stageDeals.length}</Text>
                {stageDeals.length > 0 && (
                  <Text style={s.stageValue}>
                    ₹{(stageDeals.reduce((s, d) => s + Number(d.value ?? 0), 0) / 1000).toFixed(0)}K
                  </Text>
                )}
              </View>
            </View>
            {stageDeals.length === 0
              ? <Text style={s.empty}>No deals</Text>
              : stageDeals.map(d => <DealCard key={d.id} deal={d} />)
            }
          </View>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#f8fafc' },
  content:      { padding: 16, paddingBottom: 40 },
  center:       { flex: 1, alignItems: 'center', justifyContent: 'center' },
  summary:      { backgroundColor: '#6366f1', borderRadius: 16, padding: 20, marginBottom: 20, alignItems: 'center' },
  summaryLabel: { fontSize: 12, color: 'rgba(255,255,255,0.7)', fontWeight: '600' },
  summaryValue: { fontSize: 32, fontWeight: '800', color: '#fff', marginVertical: 4 },
  summaryCount: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  column:       { marginBottom: 16 },
  stageHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 10, paddingVertical: 8, marginBottom: 8, backgroundColor: '#fff', borderRadius: 8 },
  stageTitle:   { fontSize: 13, fontWeight: '700' },
  stageCount:   { fontSize: 12, color: '#6b7280', fontWeight: '600' },
  stageValue:   { fontSize: 12, fontWeight: '700', color: '#374151' },
  card:         { backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 8, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1 },
  dealTitle:    { fontSize: 13, fontWeight: '600', color: '#111827', marginBottom: 3 },
  leadName:     { fontSize: 11, color: '#9ca3af', marginBottom: 8 },
  dealMeta:     { flexDirection: 'row', justifyContent: 'space-between' },
  dealValue:    { fontSize: 14, fontWeight: '700' },
  dealProb:     { fontSize: 11, color: '#9ca3af', fontWeight: '600' },
  empty:        { fontSize: 12, color: '#d1d5db', paddingLeft: 14, paddingBottom: 8 },
});

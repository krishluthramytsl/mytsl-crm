import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import client from '../api/client';

interface Lead {
  id: string; firstName: string; lastName: string; email?: string; company?: string;
  status: string; score: number; source: string; createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  new: '#6366f1', contacted: '#f59e0b', qualified: '#10b981',
  proposal: '#3b82f6', won: '#22c55e', lost: '#ef4444',
};

function LeadCard({ lead, onPress }: { lead: Lead; onPress: () => void }) {
  const initials = `${lead.firstName.charAt(0)}${lead.lastName.charAt(0)}`.toUpperCase();
  const statusColor = STATUS_COLORS[lead.status] ?? '#6b7280';
  return (
    <TouchableOpacity style={s.card} onPress={onPress} activeOpacity={0.7}>
      <View style={[s.avatar, { backgroundColor: statusColor + '20' }]}>
        <Text style={[s.avatarText, { color: statusColor }]}>{initials}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={s.name} numberOfLines={1}>{lead.firstName} {lead.lastName}</Text>
          <View style={[s.badge, { backgroundColor: statusColor + '15' }]}>
            <Text style={[s.badgeText, { color: statusColor }]}>{lead.status}</Text>
          </View>
        </View>
        {lead.company && <Text style={s.company} numberOfLines={1}>{lead.company}</Text>}
        {lead.email && <Text style={s.email} numberOfLines={1}>{lead.email}</Text>}
      </View>
      <View style={s.score}>
        <Text style={[s.scoreText, { color: lead.score >= 70 ? '#22c55e' : lead.score >= 40 ? '#f59e0b' : '#ef4444' }]}>
          {lead.score}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export default function LeadsScreen() {
  const navigation = useNavigation<any>();
  const [leads,     setLeads]     = useState<Lead[]>([]);
  const [total,     setTotal]     = useState(0);
  const [page,      setPage]      = useState(1);
  const [search,    setSearch]    = useState('');
  const [loading,   setLoading]   = useState(true);
  const [refreshing,setRefreshing]= useState(false);
  const [loadingMore,setLoadMore] = useState(false);

  async function load(p = 1, q = search, reset = false) {
    if (p === 1) setLoading(true);
    else setLoadMore(true);
    try {
      const { data } = await client.get('/leads', { params: { page: p, limit: 20, search: q || undefined } });
      setLeads(prev => p === 1 || reset ? data.leads : [...prev, ...data.leads]);
      setTotal(data.pagination?.total ?? data.leads.length);
      setPage(p);
    } catch {} finally { setLoading(false); setRefreshing(false); setLoadMore(false); }
  }

  useEffect(() => { load(1, ''); }, []);

  function handleSearch(text: string) {
    setSearch(text);
    const timer = setTimeout(() => load(1, text, true), 400);
    return () => clearTimeout(timer);
  }

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color="#6366f1" /></View>;

  return (
    <View style={s.container}>
      <View style={s.searchBar}>
        <TextInput
          style={s.searchInput}
          value={search}
          onChangeText={handleSearch}
          placeholder="Search leads..."
          placeholderTextColor="#9ca3af"
          clearButtonMode="while-editing"
        />
      </View>
      <FlatList
        data={leads}
        keyExtractor={i => i.id}
        renderItem={({ item }) => <LeadCard lead={item} onPress={() => navigation.navigate('LeadDetail', { id: item.id, name: `${item.firstName} ${item.lastName}` })} />}
        contentContainerStyle={{ padding: 12, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(1, search, true); }} />}
        onEndReached={() => { if (leads.length < total && !loadingMore) load(page + 1); }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={loadingMore ? <ActivityIndicator style={{ margin: 16 }} color="#6366f1" /> : null}
        ListEmptyComponent={<Text style={s.empty}>No leads found</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#f8fafc' },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center' },
  searchBar:   { padding: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  searchInput: { backgroundColor: '#f3f4f6', borderRadius: 8, padding: 10, fontSize: 15, color: '#111827' },
  card:        { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 8, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1 },
  avatar:      { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  avatarText:  { fontWeight: '700', fontSize: 15 },
  name:        { fontSize: 14, fontWeight: '600', color: '#111827', flex: 1 },
  badge:       { borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText:   { fontSize: 10, fontWeight: '600', textTransform: 'capitalize' },
  company:     { fontSize: 12, color: '#6b7280', marginTop: 2 },
  email:       { fontSize: 11, color: '#9ca3af', marginTop: 1 },
  score:       { width: 32, alignItems: 'center' },
  scoreText:   { fontSize: 16, fontWeight: '700' },
  empty:       { textAlign: 'center', color: '#9ca3af', marginTop: 40, fontSize: 14 },
});

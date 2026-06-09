import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import client from '../api/client';

interface Task {
  id: string; title: string; isCompleted: boolean; priority: string;
  dueDate?: string; lead?: { firstName: string; lastName: string; company?: string };
}

const TABS = ['all', 'today', 'overdue', 'upcoming', 'completed'] as const;
type TabKey = typeof TABS[number];

const PRIORITY_COLORS: Record<string, string> = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e' };

function TaskRow({ task, onComplete }: { task: Task; onComplete: () => void }) {
  const isPast = task.dueDate && !task.isCompleted && new Date(task.dueDate) < new Date();
  return (
    <View style={[s.row, task.isCompleted && { opacity: 0.5 }]}>
      <TouchableOpacity onPress={onComplete} disabled={task.isCompleted} style={s.check}>
        <Text style={{ fontSize: 20 }}>{task.isCompleted ? '✅' : '⭕'}</Text>
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        <Text style={[s.title, task.isCompleted && { textDecorationLine: 'line-through', color: '#9ca3af' }]} numberOfLines={2}>
          {task.title}
        </Text>
        {task.lead && <Text style={s.meta}>{task.lead.firstName} {task.lead.lastName}{task.lead.company ? ` · ${task.lead.company}` : ''}</Text>}
        {task.dueDate && (
          <Text style={[s.due, isPast && { color: '#ef4444' }]}>
            {isPast ? '⚠️ ' : ''}Due {new Date(task.dueDate).toLocaleDateString()}
          </Text>
        )}
      </View>
      <View style={[s.badge, { backgroundColor: PRIORITY_COLORS[task.priority] + '20' }]}>
        <Text style={[s.badgeText, { color: PRIORITY_COLORS[task.priority] }]}>{task.priority}</Text>
      </View>
    </View>
  );
}

export default function TasksScreen() {
  const [tasks,     setTasks]     = useState<Task[]>([]);
  const [tab,       setTab]       = useState<TabKey>('all');
  const [loading,   setLoading]   = useState(true);
  const [refreshing,setRefreshing]= useState(false);

  async function load(filter = tab, silent = false) {
    if (!silent) setLoading(true);
    try {
      const { data } = await client.get('/tasks', { params: { filter, limit: 50 } });
      setTasks(data.tasks ?? data);
    } catch {} finally { setLoading(false); setRefreshing(false); }
  }

  useEffect(() => { load(tab); }, [tab]);

  async function handleComplete(id: string) {
    await client.put(`/tasks/${id}/complete`).catch(() => {});
    setTasks(prev => prev.map(t => t.id === id ? { ...t, isCompleted: true } : t));
  }

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color="#6366f1" /></View>;

  return (
    <View style={s.container}>
      <FlatList
        data={TABS}
        horizontal
        keyExtractor={i => i}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.tabs}
        renderItem={({ item }) => (
          <TouchableOpacity style={[s.tabBtn, tab === item && s.tabBtnActive]} onPress={() => setTab(item)}>
            <Text style={[s.tabText, tab === item && s.tabTextActive]}>{item}</Text>
          </TouchableOpacity>
        )}
        ListHeaderComponent={<View style={{ width: 12 }} />}
        ListFooterComponent={<View style={{ width: 12 }} />}
      />
      <FlatList
        data={tasks}
        keyExtractor={i => i.id}
        renderItem={({ item }) => <TaskRow task={item} onComplete={() => handleComplete(item.id)} />}
        contentContainerStyle={{ padding: 12, paddingBottom: 32 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(tab, true); }} />}
        ListEmptyComponent={<Text style={s.empty}>No tasks in this category</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#f8fafc' },
  center:      { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabs:        { paddingVertical: 12, gap: 8 },
  tabBtn:      { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, backgroundColor: '#e5e7eb' },
  tabBtnActive:{ backgroundColor: '#6366f1' },
  tabText:     { fontSize: 12, fontWeight: '600', color: '#6b7280', textTransform: 'capitalize' },
  tabTextActive:{ color: '#fff' },
  row:         { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 8, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, elevation: 1 },
  check:       { flexShrink: 0 },
  title:       { fontSize: 14, fontWeight: '500', color: '#111827' },
  meta:        { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  due:         { fontSize: 11, color: '#6b7280', marginTop: 2 },
  badge:       { borderRadius: 4, paddingHorizontal: 7, paddingVertical: 3, flexShrink: 0 },
  badgeText:   { fontSize: 10, fontWeight: '600', textTransform: 'capitalize' },
  empty:       { textAlign: 'center', color: '#9ca3af', marginTop: 40, fontSize: 14 },
});

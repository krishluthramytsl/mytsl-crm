'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export type TaskFilter = 'all' | 'today' | 'overdue' | 'upcoming' | 'completed';

export interface TaskFiltersParams {
  filter?: TaskFilter;
  leadId?: string;
  assignedUserId?: string;
  priority?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export interface MemberStat {
  id: string;
  name: string;
  email: string;
  role: string;
  pending: number;
  completedThisWeek: number;
  overdue: number;
  today: number;
  highPriority: number;
  total: number;
  completionRate: number;
}

export interface TaskStats {
  totalPending: number;
  dueToday: number;
  overdue: number;
  completedThisWeek: number;
  memberStats: MemberStat[];
}

export function useTask(id: string) {
  return useQuery({
    queryKey: ['task', id],
    queryFn: async () => {
      const { data } = await api.get(`/tasks/${id}`);
      return data as any;
    },
    enabled: !!id,
  });
}

export function useTasks(filters: TaskFiltersParams = {}) {
  return useQuery({
    queryKey: ['tasks', filters],
    queryFn: async () => {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== undefined && v !== '')
      );
      const { data } = await api.get('/tasks', { params });
      return data as { data: any[]; total: number; page: number; totalPages: number };
    },
  });
}

export function useTaskStats() {
  return useQuery({
    queryKey: ['tasks-stats'],
    queryFn: async () => {
      const { data } = await api.get('/tasks/stats');
      return data as TaskStats;
    },
    refetchInterval: 60_000,
  });
}

function invalidateTasks(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['tasks'] });
  qc.invalidateQueries({ queryKey: ['tasks-stats'] });
  qc.invalidateQueries({ queryKey: ['leads'] });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      leadId?: string;
      title: string;
      description?: string;
      dueDate?: string;
      priority?: string;
      assignedTo?: string;
    }) => {
      const { data } = await api.post('/tasks', body);
      return data;
    },
    onSuccess: () => invalidateTasks(qc),
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: {
      id: string;
      title?: string;
      description?: string;
      dueDate?: string;
      priority?: string;
      assignedTo?: string;
    }) => {
      const { data } = await api.put(`/tasks/${id}`, body);
      return data;
    },
    onSuccess: () => invalidateTasks(qc),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { await api.delete(`/tasks/${id}`); },
    onSuccess: () => invalidateTasks(qc),
  });
}

export function useCompleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post(`/tasks/${id}/complete`);
      return data;
    },
    onSuccess: () => invalidateTasks(qc),
  });
}

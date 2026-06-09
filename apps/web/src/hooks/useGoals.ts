'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export type GoalType = 'revenue' | 'calls' | 'emails' | 'deals' | 'tasks' | 'leads';

export interface Goal {
  id: string;
  userId: string;
  type: GoalType;
  targetValue: number;
  period: string;
  currentValue?: number;
  user: { id: string; name: string; email: string; role?: string };
}

export function useGoals(period?: string, userId?: string) {
  return useQuery({
    queryKey: ['goals', period, userId],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (period) params['period'] = period;
      if (userId) params['userId'] = userId;
      const { data } = await api.get<Goal[]>('/goals', { params });
      return data;
    },
  });
}

export function useGoalsWithActuals(period?: string, userId?: string) {
  return useQuery({
    queryKey: ['goals-actuals', period, userId],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (period) params['period'] = period;
      if (userId) params['userId'] = userId;
      const { data } = await api.get<Goal[]>('/goals/with-actuals', { params });
      return data;
    },
  });
}

export function useUpsertGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { userId: string; type: GoalType; targetValue: number; period: string }) => {
      const { data } = await api.post<Goal>('/goals', body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goals'] });
      qc.invalidateQueries({ queryKey: ['goals-actuals'] });
    },
  });
}

export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { await api.delete(`/goals/${id}`); },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goals'] });
      qc.invalidateQueries({ queryKey: ['goals-actuals'] });
    },
  });
}

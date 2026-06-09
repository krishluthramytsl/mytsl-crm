'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

const STALE = 5 * 60 * 1000;

export function useConversionFunnel() {
  return useQuery({
    queryKey: ['analytics', 'conversion-funnel'],
    queryFn: async () => { const { data } = await api.get('/analytics/conversion-funnel'); return data as { status: string; count: number; pct: number; conversionRate: number }[]; },
    staleTime: STALE,
  });
}

export function useSourcePerformance() {
  return useQuery({
    queryKey: ['analytics', 'source-performance'],
    queryFn: async () => { const { data } = await api.get('/analytics/source-performance'); return data as { source: string; totalLeads: number; wonLeads: number; winRate: number; revenue: number }[]; },
    staleTime: STALE,
  });
}

export function useTeamPerformance() {
  return useQuery({
    queryKey: ['analytics', 'team-performance'],
    queryFn: async () => { const { data } = await api.get('/analytics/team-performance'); return data as { userId: string; name: string; role: string; leadsAssigned: number; activitiesLogged: number; tasksCompleted: number; dealsWon: number; revenue: number }[]; },
    staleTime: STALE,
  });
}

export function useActivityBreakdown() {
  return useQuery({
    queryKey: ['analytics', 'activity-breakdown'],
    queryFn: async () => { const { data } = await api.get('/analytics/activity-breakdown'); return data as { byType: { type: string; count: number }[]; overTime: { date: string; count: number }[] }; },
    staleTime: STALE,
  });
}

export function useRevenueByMonth() {
  return useQuery({
    queryKey: ['analytics', 'revenue-by-month'],
    queryFn: async () => { const { data } = await api.get('/analytics/revenue-by-month'); return data as { month: string; revenue: number }[]; },
    staleTime: STALE,
  });
}

export function useRevenueForecast() {
  return useQuery({
    queryKey: ['analytics', 'revenue-forecast'],
    queryFn: async () => { const { data } = await api.get('/analytics/revenue-forecast'); return data as { forecast: { low: number; likely: number; high: number; reasoning: string } | null; message?: string; generatedAt?: string }; },
    staleTime: 30 * 60 * 1000,
  });
}

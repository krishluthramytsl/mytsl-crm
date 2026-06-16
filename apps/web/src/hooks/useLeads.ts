'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import type { Lead, PaginatedResponse, CreateLeadRequest, UpdateLeadRequest } from '@bd-crm/shared';

export interface LeadFiltersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  source?: string;
  tags?: string;
  scoreMin?: number;
  scoreMax?: number;
  assignedTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export function useLeads(filters: LeadFiltersParams = {}) {
  return useQuery({
    queryKey: ['leads', filters],
    queryFn: async () => {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== undefined && v !== '')
      );
      const { data } = await api.get<PaginatedResponse<Lead>>('/leads', { params });
      return data;
    },
  });
}

export function useLead(id: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['leads', id],
    queryFn: async () => {
      const { data } = await api.get<Lead>(`/leads/${id}`);
      return data;
    },
    enabled: !!id,
    initialData: () => {
      // Seed from any paginated list already in cache
      const pages = queryClient.getQueriesData<{ data: Lead[] }>({ queryKey: ['leads'] });
      for (const [, page] of pages) {
        const found = page?.data?.find((l) => l.id === id);
        if (found) return found;
      }
    },
    initialDataUpdatedAt: 0, // always background-refetch to get full detail (activities, tasks, etc.)
  });
}

export function useCreateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateLeadRequest) => {
      const { data } = await api.post<Lead>('/leads', body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leads'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['companies'] });
      qc.invalidateQueries({ queryKey: ['contacts'] });
    },
  });
}

export function useUpdateLead(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: UpdateLeadRequest) => {
      const { data } = await api.put<Lead>(`/leads/${id}`, body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leads'] });
      qc.invalidateQueries({ queryKey: ['leads', id] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['companies'] });
      qc.invalidateQueries({ queryKey: ['contacts'] });
    },
  });
}

export function useDeleteLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/leads/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['leads'] }),
  });
}

export function useBulkLeads() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { action: 'status' | 'assign' | 'tag' | 'delete'; ids: string[]; status?: string; assignedTo?: string; tag?: string }) => {
      const { data } = await api.post('/leads/bulk', body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leads'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useLeadStats() {
  return useQuery({
    queryKey: ['leads', 'stats'],
    queryFn: async () => {
      const { data } = await api.get('/leads/stats');
      return data;
    },
  });
}

export function useCheckDuplicate() {
  return useMutation({
    mutationFn: async (body: { firstName: string; lastName: string; email?: string; phone?: string }) => {
      const { data } = await api.post('/ai/leads/check-duplicate', body);
      return data as { isDuplicate: boolean; matchedLeadId: string; matchType: string; confidence: number; matchedLead?: { firstName: string; lastName: string; id: string } };
    },
  });
}

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export function useDeal(id: string) {
  return useQuery({
    queryKey: ['deal', id],
    queryFn: async () => {
      const { data } = await api.get(`/deals/${id}`);
      return data as any;
    },
    enabled: !!id,
  });
}

export function useUpdateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: { id: string; [key: string]: any }) => {
      const { data } = await api.put(`/deals/${id}`, body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deals'] }),
  });
}

export function useDeals(filters: { stage?: string; leadId?: string } = {}) {
  return useQuery({
    queryKey: ['deals', filters],
    queryFn: async () => {
      const { data } = await api.get('/deals', { params: filters });
      return data as any[];
    },
  });
}

export function usePipeline() {
  return useQuery({
    queryKey: ['deals', 'pipeline'],
    queryFn: async () => {
      const { data } = await api.get('/deals');
      return data as any[];
    },
  });
}

export function useCreateDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: any) => {
      const { data } = await api.post('/deals', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deals'] }),
  });
}

export function useMoveDealStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, stage }: { id: string; stage: string }) => {
      const { data } = await api.put(`/deals/${id}/stage`, { stage });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deals'] }),
  });
}

export function useDeleteDeal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/deals/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deals'] }),
  });
}

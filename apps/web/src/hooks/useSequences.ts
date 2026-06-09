'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export interface SequenceStep {
  id: string;
  type: 'email' | 'wait';
  templateId?: string;
  subject?: string;
  body?: string;
  days?: number;
}

export interface Sequence {
  id: string;
  name: string;
  steps: SequenceStep[];
  isActive: boolean;
  enrollmentCount: number;
  createdAt: string;
  updatedAt: string;
}

export function useSequences() {
  return useQuery({
    queryKey: ['sequences'],
    queryFn: async () => {
      const { data } = await api.get<Sequence[]>('/sequences');
      return data;
    },
  });
}

export function useSequence(id: string) {
  return useQuery({
    queryKey: ['sequence', id],
    queryFn: async () => {
      const { data } = await api.get<Sequence>(`/sequences/${id}`);
      return data;
    },
    enabled: !!id,
  });
}

export function useCreateSequence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { name: string; steps: SequenceStep[] }) => {
      const { data } = await api.post<Sequence>('/sequences', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sequences'] }),
  });
}

export function useUpdateSequence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: { id: string; name?: string; steps?: SequenceStep[]; isActive?: boolean }) => {
      const { data } = await api.put<Sequence>(`/sequences/${id}`, body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sequences'] }),
  });
}

export function useDeleteSequence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { await api.delete(`/sequences/${id}`); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sequences'] }),
  });
}

export function useEnrollLeads() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ sequenceId, leadIds }: { sequenceId: string; leadIds: string[] }) => {
      const { data } = await api.post(`/sequences/${sequenceId}/enroll`, { leadIds });
      return data as { enrolled: number; skipped: number };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sequences'] }),
  });
}

export function useSequenceEnrollments(sequenceId: string) {
  return useQuery({
    queryKey: ['sequence-enrollments', sequenceId],
    queryFn: async () => {
      const { data } = await api.get(`/sequences/${sequenceId}/enrollments`);
      return data as any[];
    },
    enabled: !!sequenceId,
  });
}

export function useUnenrollLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ sequenceId, leadId }: { sequenceId: string; leadId: string }) => {
      await api.post(`/sequences/${sequenceId}/unenroll/${leadId}`);
    },
    onSuccess: (_, { sequenceId }) => qc.invalidateQueries({ queryKey: ['sequence-enrollments', sequenceId] }),
  });
}

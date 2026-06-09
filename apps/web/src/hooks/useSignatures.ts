'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export interface Signature {
  id: string; tenantId: string; leadId: string; quoteId?: string;
  title: string; signerName: string; signerEmail: string;
  status: string; signatureData?: string;
  token: string; sentAt?: string; viewedAt?: string; signedAt?: string;
  declinedAt?: string; declineReason?: string;
  createdAt: string; updatedAt: string;
  lead?: { firstName: string; lastName: string; company?: string };
}

export function useSignature(id: string) {
  return useQuery({
    queryKey: ['signature', id],
    queryFn: async () => {
      const { data } = await api.get(`/signatures/${id}`);
      return data as Signature & { lead?: { id: string; firstName: string; lastName: string; company?: string } };
    },
    enabled: !!id,
  });
}

export function useSignatures(leadId?: string) {
  return useQuery({
    queryKey: ['signatures', leadId],
    queryFn: async () => {
      const { data } = await api.get('/signatures', { params: leadId ? { leadId } : {} });
      return data as Signature[];
    },
  });
}

export function useSignatureStats() {
  return useQuery({
    queryKey: ['signature-stats'],
    queryFn: async () => {
      const { data } = await api.get('/signatures/stats');
      return data as { total: number; sent: number; viewed: number; signed: number; declined: number };
    },
  });
}

export function useCreateSignature() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { leadId: string; title: string; signerName: string; signerEmail: string; quoteId?: string }) => {
      const { data } = await api.post('/signatures', body);
      return data as Signature;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['signatures'] }); qc.invalidateQueries({ queryKey: ['signature-stats'] }); },
  });
}

export function useSendSignature() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post(`/signatures/${id}/send`);
      return data as Signature & { signUrl: string };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['signatures'] }),
  });
}

export function useDeleteSignature() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { await api.delete(`/signatures/${id}`); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['signatures'] }); qc.invalidateQueries({ queryKey: ['signature-stats'] }); },
  });
}

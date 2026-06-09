'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export interface QuoteItem { description: string; qty: number; rate: number; amount: number; }
export interface Quote {
  id: string; tenantId: string; leadId: string; title: string;
  items: QuoteItem[]; subtotal: number; taxRate: number; total: number;
  currency: string; status: string; notes?: string; sentAt?: string;
  createdAt: string; updatedAt: string;
  lead?: { id?: string; firstName: string; lastName: string; company?: string; email?: string };
}

export function useQuotes(leadId?: string) {
  return useQuery({
    queryKey: ['quotes', leadId],
    queryFn: async () => {
      const { data } = await api.get('/quotes', { params: leadId ? { leadId } : {} });
      return data as Quote[];
    },
  });
}

export function useQuote(id: string) {
  return useQuery({
    queryKey: ['quote', id],
    queryFn: async () => {
      const { data } = await api.get(`/quotes/${id}`);
      return data as Quote;
    },
    enabled: !!id,
  });
}

export function useQuoteStats() {
  return useQuery({
    queryKey: ['quote-stats'],
    queryFn: async () => {
      const { data } = await api.get('/quotes/stats');
      return data as { total: number; sent: number; accepted: number; declined: number; acceptedValue: number };
    },
  });
}

export function useCreateQuote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { leadId: string; title: string; items: QuoteItem[]; taxRate?: number; currency?: string; notes?: string }) => {
      const { data } = await api.post('/quotes', body);
      return data as Quote;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['quotes'] }); qc.invalidateQueries({ queryKey: ['quote-stats'] }); },
  });
}

export function useUpdateQuote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: Partial<Quote> & { id: string }) => {
      const { data } = await api.put(`/quotes/${id}`, body);
      return data as Quote;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['quotes'] }); qc.invalidateQueries({ queryKey: ['quote-stats'] }); },
  });
}

export function useDeleteQuote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { await api.delete(`/quotes/${id}`); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['quotes'] }); qc.invalidateQueries({ queryKey: ['quote-stats'] }); },
  });
}

export function useSendQuote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post(`/quotes/${id}/send`);
      return data as Quote;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quotes'] }),
  });
}

export function useUpdateQuoteStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { data } = await api.put(`/quotes/${id}/status`, { status });
      return data as Quote;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quotes'] }),
  });
}

export function useCreatePaymentLink() {
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.post(`/quotes/${id}/payment-link`);
      return data as { configured: boolean; paymentUrl?: string; paymentLinkId?: string; message?: string };
    },
  });
}

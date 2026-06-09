'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export function useTemplates() {
  return useQuery({
    queryKey: ['templates'],
    queryFn: async () => {
      const { data } = await api.get<EmailTemplate[]>('/templates');
      return data;
    },
  });
}

export function useTemplate(id: string) {
  return useQuery({
    queryKey: ['template', id],
    queryFn: async () => {
      const { data } = await api.get<EmailTemplate>(`/templates/${id}`);
      return data;
    },
    enabled: !!id,
  });
}

export function useCreateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { name: string; subject: string; body: string; tags?: string[] }) => {
      const { data } = await api.post<EmailTemplate>('/templates', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  });
}

export function useUpdateTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: { id: string; name: string; subject: string; body: string; tags?: string[] }) => {
      const { data } = await api.put<EmailTemplate>(`/templates/${id}`, body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  });
}

export function useDeleteTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/templates/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  });
}

export function useWriteEmail() {
  return useMutation({
    mutationFn: async (body: { leadId: string; tone: string; goal: string }) => {
      const { data } = await api.post<{ subject: string; body: string }>('/ai/write-email', body);
      return data;
    },
  });
}

// ─── Bulk email ───────────────────────────────────────────────────────────────

export function useEmailStats() {
  return useQuery({
    queryKey: ['email-stats'],
    queryFn: async () => {
      const { data } = await api.get('/email/stats');
      return data as { sent: number; opened: number; clicked: number; sentToday: number; dailyLimit: number; remaining: number };
    },
    refetchInterval: 30000,
  });
}

export function useSendBulk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { leadIds: string[]; templateId?: string; subject: string; body: string }) => {
      const { data } = await api.post('/email/send-bulk', body);
      return data as { queued: number; skipped: number; dailyRemaining: number };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['email-stats'] });
      qc.invalidateQueries({ queryKey: ['email-history'] });
    },
  });
}

export function useBestSendTime(leadId?: string) {
  return useQuery({
    queryKey: ['best-send-time', leadId ?? 'tenant'],
    queryFn: async () => {
      const params = leadId ? { leadId } : {};
      const { data } = await api.get('/email/best-time', { params });
      return data as { bestHour: number; bestDay: string; bestHourLabel: string; confidence: number; sampleSize: number; message: string };
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useEmailHistory(page = 1) {
  return useQuery({
    queryKey: ['email-history', page],
    queryFn: async () => {
      const { data } = await api.get('/email/history', { params: { page } });
      return data as { data: any[]; total: number; page: number; totalPages: number };
    },
  });
}

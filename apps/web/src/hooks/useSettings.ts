'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

// ─── Profile ─────────────────────────────────────────────────────────────────

export function useProfile() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const { data } = await api.get('/auth/me');
      return data as { id: string; email: string; name: string; role: string; tenantId: string; lastLoginAt?: string; createdAt: string };
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { name: string }) => {
      const { data } = await api.put('/auth/profile', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me'] }),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: async (body: { currentPassword: string; newPassword: string }) => {
      const { data } = await api.put('/auth/password', body);
      return data;
    },
  });
}

// ─── Team ─────────────────────────────────────────────────────────────────────

export function useTeamMembers() {
  return useQuery({
    queryKey: ['team'],
    queryFn: async () => {
      const { data } = await api.get('/auth/users');
      return data as { id: string; email: string; name: string; role: string; isActive: boolean; lastLoginAt?: string; createdAt: string }[];
    },
  });
}

export function useInviteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { email: string; name: string; password: string; role: string }) => {
      const { data } = await api.post('/auth/users', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['team'] }),
  });
}

export function useUpdateUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, role }: { id: string; role: string }) => {
      const { data } = await api.put(`/auth/users/${id}/role`, { role });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['team'] }),
  });
}

export function useToggleUserActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const { data } = await api.put(`/auth/users/${id}/active`, { isActive });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['team'] }),
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { await api.delete(`/auth/users/${id}`); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['team'] }),
  });
}

// ─── Tenant / Workspace ───────────────────────────────────────────────────────

export function useTenant() {
  return useQuery({
    queryKey: ['tenant'],
    queryFn: async () => {
      const { data } = await api.get('/auth/tenant');
      return data as { id: string; name: string; domain?: string; plan: string; logoUrl?: string | null; primaryColor?: string | null; createdAt: string };
    },
  });
}

export function useUpdateTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { name?: string; logoUrl?: string | null; primaryColor?: string | null }) => {
      const { data } = await api.put('/auth/tenant', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tenant'] }),
  });
}

// ─── ICP Config ───────────────────────────────────────────────────────────────

export function useIcpConfig() {
  return useQuery({
    queryKey: ['icp'],
    queryFn: async () => {
      const { data } = await api.get('/ai/icp');
      return data as { industries: string[]; companySizes: string[]; locations: string[]; techKeywords: string[] };
    },
  });
}

export function useUpdateIcpConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { industries: string[]; companySizes: string[]; locations: string[]; techKeywords: string[] }) => {
      const { data } = await api.put('/ai/icp', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['icp'] }),
  });
}

export function useRescoreLeads() {
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/ai/icp/rescore');
      return data;
    },
  });
}

// ─── Billing ─────────────────────────────────────────────────────────────────

export function useBillingStatus() {
  return useQuery({
    queryKey: ['billing-status'],
    queryFn: async () => {
      const { data } = await api.get('/billing/status');
      return data as {
        subscription: { plan: string; status: string; trialEndsAt?: string; currentPeriodEnd?: string };
        plan: { key: string; name: string; leadLimit: number; price: number; features: string[] };
        usage: { leadCount: number; userCount: number };
        inTrial: boolean;
        trialDaysLeft: number;
        leadUsagePct: number;
      };
    },
  });
}

export function useUpgradePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (plan: string) => {
      const { data } = await api.post('/billing/upgrade', { plan });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['billing-status'] }),
  });
}

// ─── Webhooks & Integrations ──────────────────────────────────────────────────

const WEBHOOK_EVENTS = [
  'lead.created', 'lead.updated', 'lead.deleted',
  'deal.created', 'deal.stage_changed', 'deal.won',
  'task.created', 'task.completed',
  'email.opened', 'email.clicked',
] as const;

export { WEBHOOK_EVENTS };

export function useWebhookConfig() {
  return useQuery({
    queryKey: ['webhook-config'],
    queryFn: async () => {
      const { data } = await api.get('/webhooks/config');
      return data as { url: string; secret: string; events: string[] };
    },
  });
}

export function useTestWebhook() {
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/webhooks/test');
      return data;
    },
  });
}

export function useUpdateWebhookConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { url: string; secret?: string; events: string[] }) => {
      const { data } = await api.put('/webhooks/config', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['webhook-config'] }),
  });
}

'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export function useEpcStats() {
  return useQuery({
    queryKey: ['epc-stats'],
    queryFn: async () => {
      const { data } = await api.get('/epc/stats');
      return data;
    },
  });
}

export function useEpcRecords(params: Record<string, string | number | undefined> = {}) {
  return useQuery({
    queryKey: ['epc-records', params],
    queryFn: async () => {
      const { data } = await api.get('/epc/records', { params });
      return data;
    },
  });
}

export function useEpcRecord(id: string) {
  return useQuery({
    queryKey: ['epc-record', id],
    queryFn: async () => {
      const { data } = await api.get(`/epc/records/${id}`);
      return data;
    },
    enabled: !!id,
  });
}

export function useSearchEpc() {
  return useMutation({
    mutationFn: async (body: { postcode: string; houseNumber?: string; address?: string }) => {
      const { data } = await api.post('/epc/search', body);
      return data;
    },
  });
}

export function useSaveEpcRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const { data } = await api.post('/epc/records', body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['epc-records'] });
      qc.invalidateQueries({ queryKey: ['epc-stats'] });
    },
  });
}

export function useCreateManualEpc() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const { data } = await api.post('/epc/records/manual', body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['epc-records'] });
      qc.invalidateQueries({ queryKey: ['epc-stats'] });
    },
  });
}

export function useUpdateEpcRecord(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Record<string, unknown>) => {
      const { data } = await api.patch(`/epc/records/${id}`, body);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['epc-records'] });
      qc.invalidateQueries({ queryKey: ['epc-record', id] });
      qc.invalidateQueries({ queryKey: ['epc-stats'] });
    },
  });
}

export function useDeleteEpcRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/epc/records/${id}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['epc-records'] });
      qc.invalidateQueries({ queryKey: ['epc-stats'] });
    },
  });
}

// ─── EPC User management ──────────────────────────────────────────────────────

export function useEpcUsers() {
  return useQuery({
    queryKey: ['epc-users'],
    queryFn: async () => {
      const { data } = await api.get('/epc/users');
      return data as {
        users: EpcUser[];
        scopes: EpcScopeDef[];
        stats: { total: number; admins: number; standard: number };
      };
    },
  });
}

export interface EpcUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  epcScopes: string[];
  savedEpcRecords: number;
}

export interface EpcScopeDef {
  key: string;
  label: string;
  group: string;
  description: string;
}

export function useCreateEpcUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { name: string; email: string; password: string; isAdmin?: boolean; scopes?: string[] }) => {
      const { data } = await api.post('/epc/users', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['epc-users'] }),
  });
}

export function useUpdateEpcScopes(userId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (scopes: string[]) => {
      const { data } = await api.put(`/epc/users/${userId}/scopes`, { scopes });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['epc-users'] }),
  });
}

export function useUpdateEpcUserRole(userId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (isAdmin: boolean) => {
      const { data } = await api.put(`/epc/users/${userId}/role`, { isAdmin });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['epc-users'] }),
  });
}

export function useDeleteEpcUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/epc/users/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['epc-users'] }),
  });
}

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export function useImportHistory() {
  return useQuery({
    queryKey: ['imports'],
    queryFn: async () => {
      const { data } = await api.get('/import');
      return data as any[];
    },
  });
}

export function useImportStatus(importId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: ['imports', importId, 'status'],
    queryFn: async () => {
      const { data } = await api.get(`/import/${importId}/status`);
      return data;
    },
    enabled: !!importId && enabled,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'processing' || status === 'pending' ? 2000 : false;
    },
  });
}

export function useUploadFile() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data as { importId: string; filename: string };
    },
  });
}

export function useGetPreview() {
  return useMutation({
    mutationFn: async (importId: string) => {
      const { data } = await api.get(`/import/${importId}/preview`);
      return data as { headers: string[]; suggestedMappings: Record<string, string>; preview: Record<string, string>[] };
    },
  });
}

export function useConfirmImport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ importId, mappings, duplicateAction }: { importId: string; mappings: Record<string, string>; duplicateAction: string }) => {
      const { data } = await api.post(`/import/${importId}/confirm`, { mappings, duplicateAction });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['imports'] }),
  });
}

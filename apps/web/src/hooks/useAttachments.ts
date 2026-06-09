'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export interface Attachment {
  id: string;
  name: string;
  originalName: string;
  url: string;
  size: number;
  mimeType: string;
  leadId?: string | null;
  dealId?: string | null;
  uploadedBy: { id: string; name: string };
  createdAt: string;
}

export function useAttachments(filter: { leadId?: string; dealId?: string }) {
  return useQuery({
    queryKey: ['attachments', filter],
    queryFn: async () => {
      const params = Object.fromEntries(Object.entries(filter).filter(([, v]) => v));
      const { data } = await api.get<Attachment[]>('/attachments', { params });
      return data;
    },
    enabled: !!(filter.leadId || filter.dealId),
  });
}

export function useUploadAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { file: File; leadId?: string; dealId?: string }) => {
      const form = new FormData();
      form.append('file', payload.file);
      if (payload.leadId) form.append('leadId', payload.leadId);
      if (payload.dealId) form.append('dealId', payload.dealId);
      const { data } = await api.post<Attachment>('/attachments', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['attachments', { leadId: vars.leadId }] });
      qc.invalidateQueries({ queryKey: ['attachments', { dealId: vars.dealId }] });
    },
  });
}

export function useDeleteAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { await api.delete(`/attachments/${id}`); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['attachments'] }),
  });
}

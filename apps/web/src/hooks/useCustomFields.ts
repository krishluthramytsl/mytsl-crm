'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export interface FieldDef {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'checkbox';
  options: string[];
  isRequired: boolean;
  order: number;
}

export function useCustomFieldDefs() {
  return useQuery({
    queryKey: ['custom-field-defs'],
    queryFn: async () => {
      const { data } = await api.get('/custom-fields/defs');
      return data.defs as FieldDef[];
    },
  });
}

export function useCreateCustomFieldDef() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<FieldDef>) => {
      const { data } = await api.post('/custom-fields/defs', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['custom-field-defs'] }),
  });
}

export function useUpdateCustomFieldDef(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<FieldDef>) => {
      const { data } = await api.put(`/custom-fields/defs/${id}`, body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['custom-field-defs'] }),
  });
}

export function useDeleteCustomFieldDef() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/custom-fields/defs/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['custom-field-defs'] }),
  });
}

export function useLeadCustomFields(leadId: string) {
  return useQuery({
    queryKey: ['lead-custom-fields', leadId],
    queryFn: async () => {
      const { data } = await api.get(`/custom-fields/leads/${leadId}`);
      return data as { fields: Array<{ fieldId: string; name: string; label: string; value: string | null }>; values: Record<string, string | null> };
    },
    enabled: !!leadId,
  });
}

export function useSetLeadCustomFields(leadId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: Record<string, string>) => {
      const { data } = await api.put(`/custom-fields/leads/${leadId}`, { values });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lead-custom-fields', leadId] }),
  });
}

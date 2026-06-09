'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

export interface WorkflowNode {
  id: string;
  type: string;
  data: { label: string; nodeType: string; config: Record<string, any> };
  position: { x: number; y: number };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
}

export interface Workflow {
  id: string;
  name: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  isActive: boolean;
  executionCount?: number;
  createdAt: string;
  updatedAt: string;
}

export function useWorkflows() {
  return useQuery({
    queryKey: ['workflows'],
    queryFn: async () => { const { data } = await api.get<Workflow[]>('/workflows'); return data; },
  });
}

export function useWorkflow(id: string) {
  return useQuery({
    queryKey: ['workflows', id],
    queryFn: async () => { const { data } = await api.get<Workflow>(`/workflows/${id}`); return data; },
    enabled: !!id,
  });
}

export function useCreateWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { name: string; nodes?: WorkflowNode[]; edges?: WorkflowEdge[] }) => {
      const { data } = await api.post<Workflow>('/workflows', body);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workflows'] }),
  });
}

export function useUpdateWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: { id: string; name?: string; nodes?: WorkflowNode[]; edges?: WorkflowEdge[]; isActive?: boolean }) => {
      const { data } = await api.put<Workflow>(`/workflows/${id}`, body);
      return data;
    },
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['workflows'] });
      qc.invalidateQueries({ queryKey: ['workflows', id] });
    },
  });
}

export function useDeleteWorkflow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => { await api.delete(`/workflows/${id}`); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workflows'] }),
  });
}

export function useTestWorkflow() {
  return useMutation({
    mutationFn: async ({ id, trigger, leadId }: { id: string; trigger?: string; leadId?: string }) => {
      const { data } = await api.post(`/workflows/${id}/test`, { trigger, leadId });
      return data;
    },
  });
}

export function useWorkflowExecutions(workflowId: string) {
  return useQuery({
    queryKey: ['workflow-executions', workflowId],
    queryFn: async () => { const { data } = await api.get(`/workflows/${workflowId}/executions`); return data as any[]; },
    enabled: !!workflowId,
  });
}

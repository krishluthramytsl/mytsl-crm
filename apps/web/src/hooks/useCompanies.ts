'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

export function useCompany(id: string) {
  return useQuery({
    queryKey: ['company', id],
    queryFn: async () => {
      const { data } = await api.get(`/companies/${id}`);
      return data as Company & { success: boolean };
    },
    enabled: !!id,
  });
}

export function useCompanies(params: Record<string, string | number | undefined> = {}) {
  return useQuery({
    queryKey: ['companies', params],
    queryFn: async () => {
      const { data } = await api.get('/companies', { params });
      return data as { data: Company[]; total: number; page: number; totalPages: number };
    },
  });
}

export interface Company {
  id: string;
  name: string;
  domain?: string;
  industry?: string;
  size?: string;
  revenue?: string;
  location?: string;
  website?: string;
  techStack: string[];
  leadCount: number;
  createdAt: string;
  updatedAt: string;
}

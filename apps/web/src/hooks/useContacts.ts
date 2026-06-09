'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

export function useContacts(params: Record<string, string | number | undefined> = {}) {
  return useQuery({
    queryKey: ['contacts', params],
    queryFn: async () => {
      const { data } = await api.get('/contacts', { params });
      return data as { data: Contact[]; total: number; page: number; totalPages: number };
    },
  });
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  title?: string;
  isPrimary: boolean;
  lead: { id: string; firstName: string; lastName: string; company?: string };
}

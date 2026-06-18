'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

// ── Attendance ────────────────────────────────────────────────────────────────

export function useAttendance(filters: {
  userId?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  page?: number;
  limit?: number;
} = {}) {
  return useQuery({
    queryKey: ['attendance', filters],
    queryFn: () => api.get('/attendance', { params: filters }).then(r => r.data),
  });
}

export function useTodayAttendance() {
  return useQuery({
    queryKey: ['attendance-today'],
    queryFn: () => api.get('/attendance/today').then(r => r.data),
    refetchInterval: 60 * 1000,
  });
}

export function useMyAttendance(filters: {
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
} = {}) {
  return useQuery({
    queryKey: ['attendance-my', filters],
    queryFn: () => api.get('/attendance/my', { params: filters }).then(r => r.data),
  });
}

export function useAttendanceStats(filters: { userId?: string; month?: number; year?: number } = {}) {
  return useQuery({
    queryKey: ['attendance-stats', filters],
    queryFn: () => api.get('/attendance/stats', { params: filters }).then(r => r.data),
  });
}

export function useMyAttendanceStats(filters: { month?: number; year?: number } = {}) {
  return useQuery({
    queryKey: ['attendance-my-stats', filters],
    queryFn: () => api.get('/attendance/my/stats', { params: filters }).then(r => r.data),
  });
}

export function useTeamAttendanceSummary(filters: { month?: number; year?: number } = {}) {
  return useQuery({
    queryKey: ['attendance-team-summary', filters],
    queryFn: () => api.get('/attendance/team-summary', { params: filters }).then(r => r.data),
  });
}

export function useCheckIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => api.post('/attendance/check-in', data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attendance-today'] });
      qc.invalidateQueries({ queryKey: ['attendance-my'] });
      qc.invalidateQueries({ queryKey: ['attendance-my-stats'] });
    },
  });
}

export function useCheckOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => api.post('/attendance/check-out', data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attendance-today'] });
      qc.invalidateQueries({ queryKey: ['attendance-my'] });
      qc.invalidateQueries({ queryKey: ['attendance-my-stats'] });
    },
  });
}

export function useMarkAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => api.post('/attendance', data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attendance'] });
      qc.invalidateQueries({ queryKey: ['attendance-today'] });
      qc.invalidateQueries({ queryKey: ['attendance-team-summary'] });
    },
  });
}

export function useUpdateAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: any) => api.patch(`/attendance/${id}`, data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attendance'] });
      qc.invalidateQueries({ queryKey: ['attendance-today'] });
      qc.invalidateQueries({ queryKey: ['attendance-team-summary'] });
    },
  });
}

export function useDeleteAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/attendance/${id}`).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attendance'] });
      qc.invalidateQueries({ queryKey: ['attendance-today'] });
    },
  });
}

// ── Leaves ────────────────────────────────────────────────────────────────────

export function useLeaves(filters: {
  userId?: string;
  status?: string;
  type?: string;
  page?: number;
  limit?: number;
} = {}) {
  return useQuery({
    queryKey: ['leaves', filters],
    queryFn: () => api.get('/attendance/leaves', { params: filters }).then(r => r.data),
  });
}

export function useMyLeaves(filters: { status?: string; type?: string; page?: number; limit?: number } = {}) {
  return useQuery({
    queryKey: ['leaves-my', filters],
    queryFn: () => api.get('/attendance/leaves/my', { params: filters }).then(r => r.data),
  });
}

export function useLeaveBalance(year?: number) {
  return useQuery({
    queryKey: ['leave-balance', year],
    queryFn: () => api.get('/attendance/leaves/balance', { params: year ? { year } : {} }).then(r => r.data),
  });
}

export function useCreateLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => api.post('/attendance/leaves', data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leaves'] });
      qc.invalidateQueries({ queryKey: ['leaves-my'] });
      qc.invalidateQueries({ queryKey: ['leave-balance'] });
    },
  });
}

export function useUpdateLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: any) => api.patch(`/attendance/leaves/${id}`, data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leaves'] });
      qc.invalidateQueries({ queryKey: ['leaves-my'] });
    },
  });
}

export function useApproveLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/attendance/leaves/${id}/approve`).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leaves'] });
      qc.invalidateQueries({ queryKey: ['leaves-my'] });
    },
  });
}

export function useRejectLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      api.post(`/attendance/leaves/${id}/reject`, { reason }).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leaves'] });
      qc.invalidateQueries({ queryKey: ['leaves-my'] });
    },
  });
}

export function useDeleteLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/attendance/leaves/${id}`).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['leaves'] });
      qc.invalidateQueries({ queryKey: ['leaves-my'] });
    },
  });
}

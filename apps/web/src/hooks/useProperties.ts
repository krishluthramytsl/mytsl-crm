'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface Property {
  id: string; tenantId: string; ref?: string;
  addressLine1: string; addressLine2?: string; city: string; county?: string; postcode: string;
  propertyType: string; tenure?: string; bedrooms?: number; bathrooms?: number;
  receptionRooms?: number; floorAreaSqft?: number; yearBuilt?: number;
  councilTaxBand?: string; parkingSpaces?: number; furnishingStatus?: string;
  status: string; askingPrice?: number; rentPcm?: number; currency: string;
  description?: string; features: string[];
  landlordLeadId?: string; tenantLeadId?: string; epcRecordId?: string;
  availableFrom?: string; listingDate?: string; soldDate?: string;
  isArchived: boolean; isFeatured: boolean;
  serviceCharge?: number; groundRent?: number; photos: string[]; notes?: string;
  createdAt: string; updatedAt: string;
  viewings?: PropertyViewing[]; compliance?: PropertyCompliance[];
  maintenances?: PropertyMaintenance[]; complaints?: PropertyComplaint[];
  tenancies?: Tenancy[];
}

export interface PropertyViewing {
  id: string; tenantId: string; propertyId: string; leadId?: string;
  scheduledAt: string; durationMins: number; status: string;
  conductedById?: string; notes?: string; feedback?: string;
  interested?: boolean; rating?: number; createdAt: string; updatedAt: string;
}

export interface PropertyCompliance {
  id: string; tenantId: string; propertyId: string;
  type: string; status: string; certNumber?: string;
  issuedAt?: string; expiresAt?: string; contractor?: string;
  contractorPhone?: string; cost?: number; currency: string;
  documentUrl?: string; notes?: string; createdAt: string; updatedAt: string;
}

export interface PropertyMaintenance {
  id: string; tenantId: string; propertyId: string; leadId?: string;
  title: string; description?: string; category?: string;
  priority: string; status: string;
  reportedAt: string; assignedToId?: string; contractor?: string;
  contractorPhone?: string; estimatedCost?: number; actualCost?: number;
  currency: string; scheduledDate?: string; completedAt?: string;
  resolution?: string; photos: string[]; notes?: string;
  createdAt: string; updatedAt: string;
  property?: { id: string; addressLine1: string; postcode: string };
}

export interface PropertyComplaint {
  id: string; tenantId: string; propertyId: string; leadId?: string;
  title: string; description?: string; category?: string;
  priority: string; status: string;
  reportedAt: string; assignedToId?: string;
  targetResolutionDate?: string; resolvedAt?: string;
  resolution?: string; notes?: string;
  createdAt: string; updatedAt: string;
  property?: { id: string; addressLine1: string; postcode: string };
}

export interface Tenancy {
  id: string; tenantId: string; propertyId: string; leadId?: string;
  tenancyType: string; startDate: string; endDate?: string; breakClause?: string;
  rentPcm: number; currency: string; depositAmount?: number;
  depositScheme?: string; depositRef?: string; status: string; notes?: string;
  createdAt: string; updatedAt: string;
}

export interface PropertyStats {
  total: number; available: number; underOffer: number;
  let: number; letAgreed: number; sstc: number; sold: number;
  openMaintenance: number; openComplaints: number; upcomingViewings: number;
}

// ── Property hooks ────────────────────────────────────────────────────────────

export function usePropertyStats() {
  return useQuery<PropertyStats>({
    queryKey: ['property-stats'],
    queryFn: async () => { const { data } = await api.get('/properties/stats'); return data; },
    staleTime: 30_000,
  });
}

export function useProperties(filters: Record<string, any> = {}) {
  return useQuery({
    queryKey: ['properties', filters],
    queryFn: async () => { const { data } = await api.get('/properties', { params: filters }); return data as { data: Property[]; total: number; page: number; totalPages: number }; },
  });
}

export function useProperty(id: string) {
  return useQuery<Property>({
    queryKey: ['property', id],
    queryFn: async () => { const { data } = await api.get(`/properties/${id}`); return data; },
    enabled: !!id,
  });
}

export function useCreateProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<Property>) => { const { data } = await api.post('/properties', body); return data as Property; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['properties'] }); qc.invalidateQueries({ queryKey: ['property-stats'] }); },
  });
}

export function useUpdateProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: Partial<Property> & { id: string }) => { const { data } = await api.patch(`/properties/${id}`, body); return data as Property; },
    onSuccess: (_d, vars) => { qc.invalidateQueries({ queryKey: ['property', vars.id] }); qc.invalidateQueries({ queryKey: ['properties'] }); qc.invalidateQueries({ queryKey: ['property-stats'] }); },
  });
}

export function useDeleteProperty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/properties/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['properties'] }); qc.invalidateQueries({ queryKey: ['property-stats'] }); },
  });
}

// ── Viewing hooks ─────────────────────────────────────────────────────────────

export function usePropertyViewings(propertyId: string) {
  return useQuery<PropertyViewing[]>({
    queryKey: ['property-viewings', propertyId],
    queryFn: async () => { const { data } = await api.get(`/properties/${propertyId}/viewings`); return data; },
    enabled: !!propertyId,
  });
}

export function useCreateViewing(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<PropertyViewing>) => { const { data } = await api.post(`/properties/${propertyId}/viewings`, body); return data; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['property-viewings', propertyId] }); qc.invalidateQueries({ queryKey: ['property', propertyId] }); qc.invalidateQueries({ queryKey: ['property-stats'] }); },
  });
}

export function useUpdateViewing(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: Partial<PropertyViewing> & { id: string }) => api.patch(`/properties/${propertyId}/viewings/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['property-viewings', propertyId] }); qc.invalidateQueries({ queryKey: ['property-stats'] }); },
  });
}

export function useDeleteViewing(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/properties/${propertyId}/viewings/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['property-viewings', propertyId] }); qc.invalidateQueries({ queryKey: ['property-stats'] }); },
  });
}

// ── Compliance hooks ──────────────────────────────────────────────────────────

export function usePropertyCompliance(propertyId: string) {
  return useQuery<PropertyCompliance[]>({
    queryKey: ['property-compliance', propertyId],
    queryFn: async () => { const { data } = await api.get(`/properties/${propertyId}/compliance`); return data; },
    enabled: !!propertyId,
  });
}

export function useUpsertCompliance(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<PropertyCompliance>) => { const { data } = await api.put(`/properties/${propertyId}/compliance`, body); return data; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['property-compliance', propertyId] }); qc.invalidateQueries({ queryKey: ['property', propertyId] }); },
  });
}

export function useDeleteCompliance(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (cid: string) => api.delete(`/properties/${propertyId}/compliance/${cid}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['property-compliance', propertyId] }),
  });
}

export function useComplianceDashboard() {
  return useQuery({
    queryKey: ['compliance-dashboard'],
    queryFn: async () => { const { data } = await api.get('/properties/compliance/dashboard'); return data as { expired: number; expiringSoon: number; valid: number; unknown: number; urgent: any[] }; },
    staleTime: 60_000,
  });
}

// ── Maintenance hooks ─────────────────────────────────────────────────────────

export function useMaintenance(filters: Record<string, any> = {}) {
  return useQuery({
    queryKey: ['maintenance', filters],
    queryFn: async () => { const { data } = await api.get('/properties/maintenance', { params: filters }); return data as { data: PropertyMaintenance[]; total: number; totalPages: number }; },
  });
}

export function useCreateMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<PropertyMaintenance>) => { const { data } = await api.post('/properties/maintenance', body); return data; },
    onSuccess: (_d, vars) => { qc.invalidateQueries({ queryKey: ['maintenance'] }); if (vars.propertyId) qc.invalidateQueries({ queryKey: ['property', vars.propertyId] }); qc.invalidateQueries({ queryKey: ['property-stats'] }); },
  });
}

export function useUpdateMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: Partial<PropertyMaintenance> & { id: string }) => api.patch(`/properties/maintenance/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['maintenance'] }); qc.invalidateQueries({ queryKey: ['property-stats'] }); },
  });
}

export function useDeleteMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/properties/maintenance/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['maintenance'] }); qc.invalidateQueries({ queryKey: ['property-stats'] }); },
  });
}

// ── Complaint hooks ───────────────────────────────────────────────────────────

export function useComplaints(filters: Record<string, any> = {}) {
  return useQuery({
    queryKey: ['complaints', filters],
    queryFn: async () => { const { data } = await api.get('/properties/complaints', { params: filters }); return data as { data: PropertyComplaint[]; total: number; totalPages: number }; },
  });
}

export function useCreateComplaint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<PropertyComplaint>) => { const { data } = await api.post('/properties/complaints', body); return data; },
    onSuccess: (_d, vars) => { qc.invalidateQueries({ queryKey: ['complaints'] }); if (vars.propertyId) qc.invalidateQueries({ queryKey: ['property', vars.propertyId] }); qc.invalidateQueries({ queryKey: ['property-stats'] }); },
  });
}

export function useUpdateComplaint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: Partial<PropertyComplaint> & { id: string }) => api.patch(`/properties/complaints/${id}`, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['complaints'] }); qc.invalidateQueries({ queryKey: ['property-stats'] }); },
  });
}

export function useDeleteComplaint() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/properties/complaints/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['complaints'] }); qc.invalidateQueries({ queryKey: ['property-stats'] }); },
  });
}

// ── Tenancy hooks ─────────────────────────────────────────────────────────────

export function usePropertyTenancies(propertyId: string) {
  return useQuery<Tenancy[]>({
    queryKey: ['property-tenancies', propertyId],
    queryFn: async () => { const { data } = await api.get(`/properties/${propertyId}/tenancies`); return data; },
    enabled: !!propertyId,
  });
}

export function useCreateTenancy(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<Tenancy>) => { const { data } = await api.post(`/properties/${propertyId}/tenancies`, body); return data; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['property-tenancies', propertyId] }); qc.invalidateQueries({ queryKey: ['property', propertyId] }); },
  });
}

export function useUpdateTenancy(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: Partial<Tenancy> & { id: string }) => api.patch(`/properties/${propertyId}/tenancies/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['property-tenancies', propertyId] }),
  });
}

export function useDeleteTenancy(propertyId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => api.delete(`/properties/${propertyId}/tenancies/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['property-tenancies', propertyId] }),
  });
}

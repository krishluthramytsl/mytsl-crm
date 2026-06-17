'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useProperties, usePropertyStats, useCreateProperty } from '@/hooks/useProperties';
import { useDebounce } from '@/hooks/useDebounce';
import {
  Building2, Plus, Search, X, Home, MapPin, BedDouble,
  Bath, Wrench, MessageSquare, Calendar,
  ChevronRight, Star,
} from 'lucide-react';
import { toast } from 'sonner';

const STATUS_LABEL: Record<string, string> = {
  available: 'Available', under_offer: 'Under Offer', sstc: 'SSTC',
  let_agreed: 'Let Agreed', let: 'Let', sold: 'Sold',
  withdrawn: 'Withdrawn', archived: 'Archived',
};

const STATUS_COLOR: Record<string, string> = {
  available: 'bg-green-100 text-green-800',
  under_offer: 'bg-yellow-100 text-yellow-800',
  sstc: 'bg-orange-100 text-orange-800',
  let_agreed: 'bg-blue-100 text-blue-800',
  let: 'bg-purple-100 text-purple-800',
  sold: 'bg-gray-100 text-gray-700',
  withdrawn: 'bg-red-100 text-red-700',
  archived: 'bg-gray-100 text-gray-500',
};

const TYPE_LABEL: Record<string, string> = {
  flat: 'Flat', house: 'House', bungalow: 'Bungalow', detached: 'Detached',
  semi_detached: 'Semi-Detached', terraced: 'Terraced', commercial: 'Commercial',
  hmo: 'HMO', studio: 'Studio', land: 'Land', other: 'Other',
};

const PROPERTY_TYPES = Object.entries(TYPE_LABEL);
const STATUSES = Object.entries(STATUS_LABEL).filter(([k]) => k !== 'archived');
const BEDROOMS = ['1', '2', '3', '4', '5', '6+'];

const INITIAL_FORM = {
  addressLine1: '', addressLine2: '', city: '', county: '', postcode: '',
  propertyType: 'flat', tenure: 'leasehold', bedrooms: '', bathrooms: '',
  receptionRooms: '', floorAreaSqft: '', yearBuilt: '', councilTaxBand: '',
  status: 'available', askingPrice: '', rentPcm: '', currency: 'GBP',
  description: '', ref: '', furnishingStatus: '',
};

function formatGBP(v?: number | null) {
  if (!v) return '—';
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(v);
}

export default function PropertiesPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);

  const debouncedSearch = useDebounce(search, 300);
  const { data: stats } = usePropertyStats();
  const { data, isLoading } = useProperties({
    search: debouncedSearch || undefined,
    status: status || undefined,
    propertyType: propertyType || undefined,
    bedrooms: bedrooms && bedrooms !== '6+' ? bedrooms : undefined,
    page,
  });
  const createProperty = useCreateProperty();

  const properties = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const hasFilters = search || status || propertyType || bedrooms;

  function clearFilters() { setSearch(''); setStatus(''); setPropertyType(''); setBedrooms(''); setPage(1); }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    try {
      const payload: any = { ...form };
      if (payload.bedrooms) payload.bedrooms = parseInt(payload.bedrooms);
      if (payload.bathrooms) payload.bathrooms = parseInt(payload.bathrooms);
      if (payload.receptionRooms) payload.receptionRooms = parseInt(payload.receptionRooms);
      if (payload.floorAreaSqft) payload.floorAreaSqft = parseFloat(payload.floorAreaSqft);
      if (payload.yearBuilt) payload.yearBuilt = parseInt(payload.yearBuilt);
      if (payload.askingPrice) payload.askingPrice = parseFloat(payload.askingPrice);
      if (payload.rentPcm) payload.rentPcm = parseFloat(payload.rentPcm);
      ['bedrooms','bathrooms','receptionRooms','floorAreaSqft','yearBuilt','askingPrice','rentPcm'].forEach(k => { if (!payload[k]) delete payload[k]; });
      const p = await createProperty.mutateAsync(payload);
      toast.success('Property created successfully');
      setShowCreate(false);
      setForm(INITIAL_FORM);
      router.push(`/properties/${p.id}`);
    } catch {
      // global MutationCache.onError shows the toast automatically
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Building2 className="h-6 w-6 text-primary" /> Properties
          </h1>
          <p className="text-sm text-muted-foreground">{total} properties total</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-2" /> Add Property
        </Button>
      </div>

      {/* Stats row */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Available', value: stats.available, color: 'text-green-600' },
            { label: 'Under Offer', value: stats.underOffer, color: 'text-yellow-600' },
            { label: 'Let', value: stats.let + stats.letAgreed, color: 'text-purple-600' },
            { label: 'Open Maintenance', value: stats.openMaintenance, color: 'text-orange-600' },
            { label: 'Open Complaints', value: stats.openComplaints, color: 'text-red-600' },
          ].map(s => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-4 text-center">
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search address, postcode, ref..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} className="pl-9" />
        </div>
        <Select value={status} onValueChange={v => { setStatus(v === 'all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUSES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={propertyType} onValueChange={v => { setPropertyType(v === 'all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {PROPERTY_TYPES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={bedrooms} onValueChange={v => { setBedrooms(v === 'all' ? '' : v); setPage(1); }}>
          <SelectTrigger className="w-28"><SelectValue placeholder="Beds" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any beds</SelectItem>
            {BEDROOMS.map(b => <SelectItem key={b} value={b}>{b} bed{b !== '1' && b !== '6+' ? 's' : ''}</SelectItem>)}
          </SelectContent>
        </Select>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="h-4 w-4 mr-1" /> Clear
          </Button>
        )}
      </div>

      {/* Properties grid */}
      {isLoading ? (
        <div className="py-20 text-center text-muted-foreground">Loading properties...</div>
      ) : properties.length === 0 ? (
        <div className="py-20 text-center space-y-3">
          <Building2 className="h-12 w-12 mx-auto text-muted-foreground/30" />
          <p className="text-muted-foreground">No properties found</p>
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Plus className="h-3.5 w-3.5 mr-1.5" /> Add your first property
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {properties.map((p: any) => (
            <div
              key={p.id}
              onClick={() => router.push(`/properties/${p.id}`)}
              className="rounded-xl border border-border bg-card p-5 cursor-pointer hover:shadow-md hover:border-primary/30 transition-all space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[p.status] ?? ''}`}>
                      {STATUS_LABEL[p.status] ?? p.status}
                    </span>
                    {p.isFeatured && <Star className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500" />}
                  </div>
                  <p className="font-semibold text-foreground mt-1.5 truncate">{p.addressLine1}</p>
                  {p.addressLine2 && <p className="text-xs text-muted-foreground truncate">{p.addressLine2}</p>}
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <MapPin className="h-3 w-3" />{p.city}{p.postcode ? `, ${p.postcode}` : ''}
                  </p>
                </div>
                <div className="flex-shrink-0 h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Home className="h-5 w-5 text-primary" />
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{TYPE_LABEL[p.propertyType] ?? p.propertyType}</span>
                {p.bedrooms && <span className="flex items-center gap-0.5"><BedDouble className="h-3 w-3" />{p.bedrooms}</span>}
                {p.bathrooms && <span className="flex items-center gap-0.5"><Bath className="h-3 w-3" />{p.bathrooms}</span>}
                {p.floorAreaSqft && <span>{p.floorAreaSqft} sqft</span>}
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-border">
                <div>
                  {p.askingPrice && <p className="text-sm font-bold text-foreground">{formatGBP(p.askingPrice)}</p>}
                  {p.rentPcm && <p className={`text-sm font-bold text-foreground ${p.askingPrice ? 'text-xs font-normal text-muted-foreground' : ''}`}>{formatGBP(p.rentPcm)}{p.askingPrice ? '' : ' pcm'}</p>}
                </div>
                <div className="flex items-center gap-2">
                  {(p.maintenances?.length ?? 0) > 0 && (
                    <span className="flex items-center gap-0.5 text-xs text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded-full">
                      <Wrench className="h-3 w-3" />{p.maintenances.length}
                    </span>
                  )}
                  {(p.complaints?.length ?? 0) > 0 && (
                    <span className="flex items-center gap-0.5 text-xs text-red-600 bg-red-50 px-1.5 py-0.5 rounded-full">
                      <MessageSquare className="h-3 w-3" />{p.complaints.length}
                    </span>
                  )}
                  {(p.viewings?.filter((v: any) => new Date(v.scheduledAt) >= new Date()).length ?? 0) > 0 && (
                    <span className="flex items-center gap-0.5 text-xs text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-full">
                      <Calendar className="h-3 w-3" />{p.viewings.filter((v: any) => new Date(v.scheduledAt) >= new Date()).length}
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-sm text-muted-foreground">Page {page} of {totalPages} · {total} total</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      {/* Create dialog */}
      <Dialog open={showCreate} onOpenChange={o => !o && setShowCreate(false)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Add Property</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 pt-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Address</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label>Address line 1 *</Label>
                <Input value={form.addressLine1} onChange={e => setForm(p => ({ ...p, addressLine1: e.target.value }))} placeholder="12 Baker Street" required />
              </div>
              <div className="space-y-1.5">
                <Label>Address line 2</Label>
                <Input value={form.addressLine2} onChange={e => setForm(p => ({ ...p, addressLine2: e.target.value }))} placeholder="Flat 2" />
              </div>
              <div className="space-y-1.5">
                <Label>City *</Label>
                <Input value={form.city} onChange={e => setForm(p => ({ ...p, city: e.target.value }))} placeholder="London" required />
              </div>
              <div className="space-y-1.5">
                <Label>County</Label>
                <Input value={form.county} onChange={e => setForm(p => ({ ...p, county: e.target.value }))} placeholder="Greater London" />
              </div>
              <div className="space-y-1.5">
                <Label>Postcode *</Label>
                <Input value={form.postcode} onChange={e => setForm(p => ({ ...p, postcode: e.target.value.toUpperCase() }))} placeholder="SW1A 1AA" required />
              </div>
            </div>

            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pt-2">Property Details</p>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Type *</Label>
                <Select value={form.propertyType} onValueChange={v => setForm(p => ({ ...p, propertyType: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PROPERTY_TYPES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Tenure</Label>
                <Select value={form.tenure} onValueChange={v => setForm(p => ({ ...p, tenure: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="freehold">Freehold</SelectItem>
                    <SelectItem value="leasehold">Leasehold</SelectItem>
                    <SelectItem value="commonhold">Commonhold</SelectItem>
                    <SelectItem value="share_of_freehold">Share of Freehold</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Bedrooms</Label>
                <Input type="number" min="0" value={form.bedrooms} onChange={e => setForm(p => ({ ...p, bedrooms: e.target.value }))} placeholder="2" />
              </div>
              <div className="space-y-1.5">
                <Label>Bathrooms</Label>
                <Input type="number" min="0" value={form.bathrooms} onChange={e => setForm(p => ({ ...p, bathrooms: e.target.value }))} placeholder="1" />
              </div>
              <div className="space-y-1.5">
                <Label>Reception rooms</Label>
                <Input type="number" min="0" value={form.receptionRooms} onChange={e => setForm(p => ({ ...p, receptionRooms: e.target.value }))} placeholder="1" />
              </div>
              <div className="space-y-1.5">
                <Label>Floor area (sqft)</Label>
                <Input type="number" min="0" value={form.floorAreaSqft} onChange={e => setForm(p => ({ ...p, floorAreaSqft: e.target.value }))} placeholder="750" />
              </div>
              <div className="space-y-1.5">
                <Label>Year built</Label>
                <Input type="number" value={form.yearBuilt} onChange={e => setForm(p => ({ ...p, yearBuilt: e.target.value }))} placeholder="1995" />
              </div>
              <div className="space-y-1.5">
                <Label>Council tax band</Label>
                <Select value={form.councilTaxBand} onValueChange={v => setForm(p => ({ ...p, councilTaxBand: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{['A','B','C','D','E','F','G','H'].map(b => <SelectItem key={b} value={b}>Band {b}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pt-2">Pricing</p>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Asking price (£)</Label>
                <Input type="number" min="0" value={form.askingPrice} onChange={e => setForm(p => ({ ...p, askingPrice: e.target.value }))} placeholder="350000" />
              </div>
              <div className="space-y-1.5">
                <Label>Rent pcm (£)</Label>
                <Input type="number" min="0" value={form.rentPcm} onChange={e => setForm(p => ({ ...p, rentPcm: e.target.value }))} placeholder="1500" />
              </div>
              <div className="space-y-1.5">
                <Label>Internal ref</Label>
                <Input value={form.ref} onChange={e => setForm(p => ({ ...p, ref: e.target.value }))} placeholder="PROP-001" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <textarea
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
                rows={3}
                value={form.description}
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                placeholder="Describe the property..."
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button type="submit" disabled={createProperty.isPending || !form.addressLine1 || !form.city || !form.postcode}>
                {createProperty.isPending ? 'Creating...' : 'Create property'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

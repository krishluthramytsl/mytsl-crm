'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  useProperty, useUpdateProperty, useDeleteProperty,
  useCreateViewing, useUpdateViewing, useDeleteViewing,
  useUpsertCompliance, useDeleteCompliance,
  useCreateTenancy, useUpdateTenancy, useDeleteTenancy,
  useCreateMaintenance, useUpdateMaintenance, useDeleteMaintenance,
  useCreateComplaint, useUpdateComplaint, useDeleteComplaint,
} from '@/hooks/useProperties';
import {
  ArrowLeft, Building2, MapPin, BedDouble, Bath, Pencil, Trash2,
  Plus, Calendar, AlertTriangle, Wrench, MessageSquare, Shield,
  FileText, Banknote, Star, MoreHorizontal, Activity,
} from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtGBP(v?: number | null, pcm = false) {
  if (!v && v !== 0) return '—';
  const s = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(v);
  return pcm ? `${s} pcm` : s;
}
function fmtDate(d?: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
function fmtDateTime(d?: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function daysUntil(d?: string | null) {
  if (!d) return null;
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
}
function apiErrMsg(err: any) {
  return err?.response?.data?.error ?? err?.message ?? 'Something went wrong';
}

const STATUS_COLOR: Record<string, string> = {
  available: 'bg-green-100 text-green-800', under_offer: 'bg-yellow-100 text-yellow-800',
  sstc: 'bg-orange-100 text-orange-800', let_agreed: 'bg-blue-100 text-blue-800',
  let: 'bg-purple-100 text-purple-800', sold: 'bg-gray-100 text-gray-700',
  withdrawn: 'bg-red-100 text-red-700', archived: 'bg-gray-100 text-gray-500',
};
const STATUS_LABEL: Record<string, string> = {
  available: 'Available', under_offer: 'Under Offer', sstc: 'SSTC',
  let_agreed: 'Let Agreed', let: 'Let', sold: 'Sold', withdrawn: 'Withdrawn', archived: 'Archived',
};
const TYPE_LABEL: Record<string, string> = {
  flat: 'Flat', house: 'House', bungalow: 'Bungalow', detached: 'Detached',
  semi_detached: 'Semi-Detached', terraced: 'Terraced', commercial: 'Commercial',
  hmo: 'HMO', studio: 'Studio', land: 'Land', other: 'Other',
};
const COMPLIANCE_LABEL: Record<string, string> = {
  gas_safety: 'Gas Safety', eicr: 'EICR', epc: 'EPC', hmo_licence: 'HMO Licence',
  fire_safety_risk: 'Fire Safety Risk', legionella: 'Legionella', pat_testing: 'PAT Testing',
  asbestos: 'Asbestos', deposit_protection: 'Deposit Protection',
};
const COMPLIANCE_TYPES = Object.entries(COMPLIANCE_LABEL);
const PRIORITY_COLOR: Record<string, string> = {
  low: 'bg-gray-100 text-gray-600', medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-orange-100 text-orange-700', urgent: 'bg-red-100 text-red-700',
  emergency: 'bg-red-600 text-white',
};
const MAINT_STATUS_LABEL: Record<string, string> = {
  reported: 'Reported', triaged: 'Triaged', contractor_assigned: 'Contractor Assigned',
  in_progress: 'In Progress', awaiting_parts: 'Awaiting Parts', awaiting_access: 'Awaiting Access',
  completed: 'Completed', closed: 'Closed', cancelled: 'Cancelled',
};
const COMPLAINT_STATUS_LABEL: Record<string, string> = {
  open: 'Open', under_review: 'Under Review', awaiting_response: 'Awaiting Response',
  escalated: 'Escalated', resolved: 'Resolved', closed: 'Closed',
};
const VIEWING_STATUS_LABEL: Record<string, string> = {
  scheduled: 'Scheduled', confirmed: 'Confirmed', completed: 'Completed',
  cancelled: 'Cancelled', no_show: 'No Show',
};
const MAINT_CATEGORIES = ['Plumbing','Electrical','Heating','Roofing','Structural','Damp','Pest Control','Locks & Security','Appliances','Decoration','Garden','Other'];
const COMPLAINT_CATEGORIES = ['Noise','Damp & Mould','Repairs Overdue','Rent Dispute','Neighbour Dispute','Anti-Social Behaviour','Property Condition','Agent Conduct','Other'];

// Small reusable error banner
function ErrBanner({ msg }: { msg: string }) {
  return <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">{msg}</p>;
}

// Compliance row sub-component
function ComplianceRow({ item, onEdit, onDelete }: { item: any; onEdit: () => void; onDelete: () => void }) {
  const days = daysUntil(item.expiresAt);
  const isExpired = item.status === 'expired' || (days !== null && days < 0);
  const isWarning = days !== null && days >= 0 && days <= 90;
  return (
    <div className="flex items-center justify-between py-3 px-4 hover:bg-muted/30 transition-colors">
      <div className="flex items-center gap-3">
        <div className={`h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isExpired ? 'bg-red-100' : isWarning ? 'bg-yellow-100' : 'bg-green-100'}`}>
          <Shield className={`h-4 w-4 ${isExpired ? 'text-red-600' : isWarning ? 'text-yellow-600' : 'text-green-600'}`} />
        </div>
        <div>
          <p className="text-sm font-medium">{COMPLIANCE_LABEL[item.type] ?? item.type}</p>
          <p className="text-xs text-muted-foreground">
            {item.certNumber ? `Cert: ${item.certNumber} · ` : ''}{item.contractor ? `${item.contractor} · ` : ''}
            {item.expiresAt ? `Expires ${fmtDate(item.expiresAt)}` : 'No expiry set'}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
          isExpired ? 'bg-red-100 text-red-700' :
          isWarning ? 'bg-yellow-100 text-yellow-700' :
          item.status === 'valid' ? 'bg-green-100 text-green-700' :
          'bg-gray-100 text-gray-600'
        }`}>
          {isExpired && item.status !== 'expired' ? 'Expired' :
           isWarning && item.status === 'valid' ? `${days}d left` :
           item.status.replace('_', ' ')}
        </span>
        <DropdownMenu>
          <DropdownMenuTrigger className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent">
            <MoreHorizontal className="h-3.5 w-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onEdit}><Pencil className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
            <DropdownMenuItem className="text-destructive" onClick={onDelete}><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: property, isLoading } = useProperty(id);
  const updateProp = useUpdateProperty();
  const deleteProp = useDeleteProperty();

  const [showEditProp, setShowEditProp] = useState(false);
  const [editPropErr, setEditPropErr] = useState('');
  const [editForm, setEditForm] = useState<any>({});

  // Viewing
  const createViewing = useCreateViewing(id);
  const updateViewing = useUpdateViewing(id);
  const deleteViewing = useDeleteViewing(id);
  const [showViewing, setShowViewing] = useState(false);
  const [editViewing, setEditViewing] = useState<any>(null);
  const [viewingErr, setViewingErr] = useState('');
  const [viewingForm, setViewingForm] = useState({ scheduledAt: '', durationMins: '30', status: 'scheduled', notes: '', feedback: '' });

  // Compliance
  const upsertCompliance = useUpsertCompliance(id);
  const deleteCompliance = useDeleteCompliance(id);
  const [showCompliance, setShowCompliance] = useState(false);
  const [complianceErr, setComplianceErr] = useState('');
  const [complianceForm, setComplianceForm] = useState<any>({ type: 'gas_safety', status: 'valid', certNumber: '', issuedAt: '', expiresAt: '', contractor: '', contractorPhone: '', cost: '', notes: '' });

  // Maintenance
  const createMaintenance = useCreateMaintenance();
  const updateMaintenance = useUpdateMaintenance();
  const deleteMaintenance = useDeleteMaintenance();
  const [showMaint, setShowMaint] = useState(false);
  const [editMaint, setEditMaint] = useState<any>(null);
  const [maintErr, setMaintErr] = useState('');
  const [maintForm, setMaintForm] = useState({ title: '', description: '', category: '', priority: 'medium', status: 'reported', contractor: '', contractorPhone: '', estimatedCost: '', scheduledDate: '', notes: '' });

  // Complaint
  const createComplaint = useCreateComplaint();
  const updateComplaint = useUpdateComplaint();
  const deleteComplaint = useDeleteComplaint();
  const [showComplaint, setShowComplaint] = useState(false);
  const [editComplaint, setEditComplaint] = useState<any>(null);
  const [complaintErr, setComplaintErr] = useState('');
  const [complaintForm, setComplaintForm] = useState({ title: '', description: '', category: '', priority: 'medium', status: 'open', targetResolutionDate: '', notes: '' });

  // Tenancy
  const createTenancy = useCreateTenancy(id);
  const updateTenancy = useUpdateTenancy(id);
  const deleteTenancy = useDeleteTenancy(id);
  const [showTenancy, setShowTenancy] = useState(false);
  const [editTenancy, setEditTenancy] = useState<any>(null);
  const [tenancyErr, setTenancyErr] = useState('');
  const [tenancyForm, setTenancyForm] = useState({ tenancyType: 'AST', startDate: '', endDate: '', rentPcm: '', depositAmount: '', depositScheme: '', depositRef: '', status: 'active', notes: '' });

  if (isLoading) return <div className="p-8 text-center text-muted-foreground">Loading property...</div>;
  if (!property) return (
    <div className="p-8 text-center">
      <p className="text-muted-foreground">Property not found</p>
      <Button className="mt-3" variant="outline" onClick={() => router.push('/properties')}>Back</Button>
    </div>
  );

  const viewings = property.viewings ?? [];
  const compliance = property.compliance ?? [];
  const maintenances = property.maintenances ?? [];
  const complaints = property.complaints ?? [];
  const tenancies = property.tenancies ?? [];

  const openMaint = maintenances.filter((m: any) => !['completed','closed','cancelled'].includes(m.status));
  const openComplaints = complaints.filter((c: any) => !['resolved','closed'].includes(c.status));
  const activeTenancy = tenancies.find((t: any) => t.status === 'active');

  // ── Edit property ───────────────────────────────────────────────────────────
  function openEditProp() {
    setEditPropErr('');
    setEditForm({
      addressLine1: property.addressLine1, addressLine2: property.addressLine2 ?? '',
      city: property.city, county: property.county ?? '', postcode: property.postcode,
      propertyType: property.propertyType, tenure: property.tenure ?? '',
      bedrooms: property.bedrooms ?? '', bathrooms: property.bathrooms ?? '',
      receptionRooms: property.receptionRooms ?? '', floorAreaSqft: property.floorAreaSqft ?? '',
      yearBuilt: property.yearBuilt ?? '', councilTaxBand: property.councilTaxBand ?? '',
      status: property.status, askingPrice: property.askingPrice ?? '',
      rentPcm: property.rentPcm ?? '', description: property.description ?? '',
      ref: property.ref ?? '', isFeatured: property.isFeatured,
      serviceCharge: property.serviceCharge ?? '', groundRent: property.groundRent ?? '',
      availableFrom: property.availableFrom ? property.availableFrom.slice(0, 10) : '',
    });
    setShowEditProp(true);
  }

  async function handleUpdateProp(e: React.FormEvent) {
    e.preventDefault();
    setEditPropErr('');
    try {
      const payload: any = { ...editForm };
      ['bedrooms','bathrooms','receptionRooms','yearBuilt'].forEach(k => { if (payload[k]) payload[k] = parseInt(payload[k]); else delete payload[k]; });
      ['floorAreaSqft','askingPrice','rentPcm','serviceCharge','groundRent'].forEach(k => { if (payload[k]) payload[k] = parseFloat(payload[k]); else delete payload[k]; });
      await updateProp.mutateAsync({ id, ...payload });
      setShowEditProp(false);
    } catch (err) { setEditPropErr(apiErrMsg(err)); }
  }

  async function handleDeleteProp() {
    if (!confirm('Archive this property? It will be hidden from the list.')) return;
    await deleteProp.mutateAsync(id);
    router.push('/properties');
  }

  // ── Viewing ─────────────────────────────────────────────────────────────────
  function openNewViewing() {
    setEditViewing(null); setViewingErr('');
    setViewingForm({ scheduledAt: '', durationMins: '30', status: 'scheduled', notes: '', feedback: '' });
    setShowViewing(true);
  }
  function openEditViewingDialog(v: any) {
    setEditViewing(v); setViewingErr('');
    setViewingForm({ scheduledAt: v.scheduledAt.slice(0,16), durationMins: String(v.durationMins), status: v.status, notes: v.notes ?? '', feedback: v.feedback ?? '' });
    setShowViewing(true);
  }
  async function submitViewing(e: React.FormEvent) {
    e.preventDefault(); setViewingErr('');
    try {
      const body = { ...viewingForm, durationMins: parseInt(viewingForm.durationMins) };
      if (editViewing) await updateViewing.mutateAsync({ id: editViewing.id, ...body });
      else await createViewing.mutateAsync(body);
      setShowViewing(false);
    } catch (err) { setViewingErr(apiErrMsg(err)); }
  }

  // ── Compliance ──────────────────────────────────────────────────────────────
  function openComplianceDialog(c?: any) {
    setComplianceErr('');
    setComplianceForm(c ? {
      type: c.type, status: c.status, certNumber: c.certNumber ?? '', issuedAt: c.issuedAt?.slice(0,10) ?? '',
      expiresAt: c.expiresAt?.slice(0,10) ?? '', contractor: c.contractor ?? '',
      contractorPhone: c.contractorPhone ?? '', cost: c.cost ?? '', notes: c.notes ?? '',
    } : { type: 'gas_safety', status: 'valid', certNumber: '', issuedAt: '', expiresAt: '', contractor: '', contractorPhone: '', cost: '', notes: '' });
    setShowCompliance(true);
  }
  async function submitCompliance(e: React.FormEvent) {
    e.preventDefault(); setComplianceErr('');
    try {
      const body: any = { ...complianceForm };
      if (body.cost) body.cost = parseFloat(body.cost);
      await upsertCompliance.mutateAsync(body);
      setShowCompliance(false);
    } catch (err) { setComplianceErr(apiErrMsg(err)); }
  }

  // ── Maintenance ─────────────────────────────────────────────────────────────
  function openNewMaint() {
    setEditMaint(null); setMaintErr('');
    setMaintForm({ title: '', description: '', category: '', priority: 'medium', status: 'reported', contractor: '', contractorPhone: '', estimatedCost: '', scheduledDate: '', notes: '' });
    setShowMaint(true);
  }
  function openEditMaintDialog(m: any) {
    setEditMaint(m); setMaintErr('');
    setMaintForm({ title: m.title, description: m.description ?? '', category: m.category ?? '', priority: m.priority, status: m.status, contractor: m.contractor ?? '', contractorPhone: m.contractorPhone ?? '', estimatedCost: m.estimatedCost ? String(m.estimatedCost) : '', scheduledDate: m.scheduledDate?.slice(0,10) ?? '', notes: m.notes ?? '' });
    setShowMaint(true);
  }
  async function submitMaintenance(e: React.FormEvent) {
    e.preventDefault(); setMaintErr('');
    try {
      const body: any = { ...maintForm, propertyId: id };
      if (body.estimatedCost) body.estimatedCost = parseFloat(body.estimatedCost); else delete body.estimatedCost;
      if (!body.scheduledDate) delete body.scheduledDate;
      if (editMaint) await updateMaintenance.mutateAsync({ id: editMaint.id, ...body });
      else await createMaintenance.mutateAsync(body);
      setShowMaint(false);
    } catch (err) { setMaintErr(apiErrMsg(err)); }
  }

  // ── Complaint ───────────────────────────────────────────────────────────────
  function openNewComplaint() {
    setEditComplaint(null); setComplaintErr('');
    setComplaintForm({ title: '', description: '', category: '', priority: 'medium', status: 'open', targetResolutionDate: '', notes: '' });
    setShowComplaint(true);
  }
  function openEditComplaintDialog(c: any) {
    setEditComplaint(c); setComplaintErr('');
    setComplaintForm({ title: c.title, description: c.description ?? '', category: c.category ?? '', priority: c.priority, status: c.status, targetResolutionDate: c.targetResolutionDate?.slice(0,10) ?? '', notes: c.notes ?? '' });
    setShowComplaint(true);
  }
  async function submitComplaint(e: React.FormEvent) {
    e.preventDefault(); setComplaintErr('');
    try {
      const body: any = { ...complaintForm, propertyId: id };
      if (editComplaint) await updateComplaint.mutateAsync({ id: editComplaint.id, ...body });
      else await createComplaint.mutateAsync(body);
      setShowComplaint(false);
    } catch (err) { setComplaintErr(apiErrMsg(err)); }
  }

  // ── Tenancy ─────────────────────────────────────────────────────────────────
  function openNewTenancy() {
    setEditTenancy(null); setTenancyErr('');
    setTenancyForm({ tenancyType: 'AST', startDate: '', endDate: '', rentPcm: '', depositAmount: '', depositScheme: '', depositRef: '', status: 'active', notes: '' });
    setShowTenancy(true);
  }
  function openEditTenancyDialog(t: any) {
    setEditTenancy(t); setTenancyErr('');
    setTenancyForm({ tenancyType: t.tenancyType, startDate: t.startDate.slice(0,10), endDate: t.endDate?.slice(0,10) ?? '', rentPcm: String(t.rentPcm), depositAmount: t.depositAmount ? String(t.depositAmount) : '', depositScheme: t.depositScheme ?? '', depositRef: t.depositRef ?? '', status: t.status, notes: t.notes ?? '' });
    setShowTenancy(true);
  }
  async function submitTenancy(e: React.FormEvent) {
    e.preventDefault(); setTenancyErr('');
    try {
      const body: any = { ...tenancyForm };
      if (body.rentPcm) body.rentPcm = parseFloat(body.rentPcm); else delete body.rentPcm;
      if (body.depositAmount) body.depositAmount = parseFloat(body.depositAmount); else delete body.depositAmount;
      if (!body.endDate) delete body.endDate;
      if (editTenancy) await updateTenancy.mutateAsync({ id: editTenancy.id, ...body });
      else await createTenancy.mutateAsync(body);
      setShowTenancy(false);
    } catch (err) { setTenancyErr(apiErrMsg(err)); }
  }

  return (
    <div className="space-y-5">
      {/* Back + actions */}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => router.push('/properties')}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to properties
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={openEditProp}><Pencil className="h-3.5 w-3.5 mr-1.5" />Edit</Button>
          <Button variant="destructive" size="sm" onClick={handleDeleteProp}><Trash2 className="h-3.5 w-3.5 mr-1.5" />Archive</Button>
        </div>
      </div>

      {/* Header card */}
      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Building2 className="h-7 w-7 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLOR[property.status] ?? ''}`}>
                {STATUS_LABEL[property.status] ?? property.status}
              </span>
              {property.isFeatured && <span className="flex items-center gap-0.5 text-xs text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full border border-yellow-200"><Star className="h-3 w-3 fill-yellow-500" />Featured</span>}
              {property.ref && <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">Ref: {property.ref}</span>}
            </div>
            <h1 className="text-xl font-bold text-foreground">{property.addressLine1}{property.addressLine2 ? `, ${property.addressLine2}` : ''}</h1>
            <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
              <MapPin className="h-3.5 w-3.5" />{[property.city, property.county, property.postcode].filter(Boolean).join(', ')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border">
          <div><p className="text-xs text-muted-foreground">Type</p><p className="text-sm font-medium">{TYPE_LABEL[property.propertyType] ?? property.propertyType}{property.tenure ? ` · ${property.tenure.replace('_',' ')}` : ''}</p></div>
          {property.bedrooms != null && <div><p className="text-xs text-muted-foreground">Bedrooms</p><p className="text-sm font-medium flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" />{property.bedrooms}</p></div>}
          {property.bathrooms != null && <div><p className="text-xs text-muted-foreground">Bathrooms</p><p className="text-sm font-medium flex items-center gap-1"><Bath className="h-3.5 w-3.5" />{property.bathrooms}</p></div>}
          {property.floorAreaSqft && <div><p className="text-xs text-muted-foreground">Floor area</p><p className="text-sm font-medium">{property.floorAreaSqft} sqft</p></div>}
          {property.councilTaxBand && <div><p className="text-xs text-muted-foreground">Council tax</p><p className="text-sm font-medium">Band {property.councilTaxBand}</p></div>}
          {property.yearBuilt && <div><p className="text-xs text-muted-foreground">Year built</p><p className="text-sm font-medium">{property.yearBuilt}</p></div>}
          {property.askingPrice && <div><p className="text-xs text-muted-foreground">Asking price</p><p className="text-sm font-bold text-green-600">{fmtGBP(property.askingPrice)}</p></div>}
          {property.rentPcm && <div><p className="text-xs text-muted-foreground">Rent</p><p className="text-sm font-bold text-blue-600">{fmtGBP(property.rentPcm, true)}</p></div>}
        </div>

        {property.description && <p className="text-sm text-muted-foreground pt-1 border-t border-border">{property.description}</p>}
      </div>

      {/* Open issue alert */}
      {(openMaint.length > 0 || openComplaints.length > 0) && (
        <div className="flex items-center gap-3 px-4 py-3 bg-orange-50 border border-orange-200 rounded-lg">
          <AlertTriangle className="h-4 w-4 text-orange-600 flex-shrink-0" />
          <p className="text-sm text-orange-800">
            {openMaint.length > 0 && `${openMaint.length} open maintenance issue${openMaint.length > 1 ? 's' : ''}`}
            {openMaint.length > 0 && openComplaints.length > 0 && ' · '}
            {openComplaints.length > 0 && `${openComplaints.length} open complaint${openComplaints.length > 1 ? 's' : ''}`}
          </p>
        </div>
      )}

      {/* Active tenancy strip */}
      {activeTenancy && (
        <div className="flex items-center gap-3 px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg">
          <FileText className="h-4 w-4 text-blue-600 flex-shrink-0" />
          <p className="text-sm text-blue-800">
            Active {activeTenancy.tenancyType} tenancy · {fmtGBP(activeTenancy.rentPcm, true)} · from {fmtDate(activeTenancy.startDate)}{activeTenancy.endDate ? ` to ${fmtDate(activeTenancy.endDate)}` : ' (periodic)'}
          </p>
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue="maintenance">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="viewings">Viewings ({viewings.length})</TabsTrigger>
          <TabsTrigger value="compliance">
            Compliance ({compliance.length})
            {compliance.some((c: any) => c.status === 'expired' || (daysUntil(c.expiresAt) !== null && daysUntil(c.expiresAt)! < 90)) && (
              <span className="ml-1.5 bg-yellow-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">!</span>
            )}
          </TabsTrigger>
          <TabsTrigger value="tenancies">Tenancies ({tenancies.length})</TabsTrigger>
          <TabsTrigger value="maintenance">
            Maintenance
            {openMaint.length > 0 && <span className="ml-1.5 bg-orange-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{openMaint.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="complaints">
            Complaints
            {openComplaints.length > 0 && <span className="ml-1.5 bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">{openComplaints.length}</span>}
          </TabsTrigger>
          <TabsTrigger value="financial">Financial</TabsTrigger>
        </TabsList>

        {/* ── Viewings ──────────────────────────────────────────────────────────── */}
        <TabsContent value="viewings" className="mt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <p className="text-sm font-semibold">Viewings ({viewings.length})</p>
              <Button size="sm" onClick={openNewViewing}><Plus className="h-3.5 w-3.5 mr-1.5" />Schedule</Button>
            </div>
            {viewings.length === 0 ? <p className="text-center text-sm text-muted-foreground py-10">No viewings scheduled</p> : (
              <div className="divide-y divide-border">
                {viewings.map((v: any) => (
                  <div key={v.id} className="flex items-center gap-4 px-5 py-3.5">
                    <div className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 ${v.status === 'completed' ? 'bg-green-50' : v.status === 'cancelled' || v.status === 'no_show' ? 'bg-red-50' : 'bg-blue-50'}`}>
                      <Calendar className={`h-4 w-4 ${v.status === 'completed' ? 'text-green-600' : v.status === 'cancelled' || v.status === 'no_show' ? 'text-red-500' : 'text-blue-600'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{fmtDateTime(v.scheduledAt)}</p>
                      <p className="text-xs text-muted-foreground">{v.durationMins} min</p>
                      {v.feedback && <p className="text-xs text-muted-foreground mt-0.5 italic">"{v.feedback}"</p>}
                      {v.notes && <p className="text-xs text-muted-foreground mt-0.5">{v.notes}</p>}
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${v.status === 'completed' ? 'bg-green-100 text-green-700' : v.status === 'confirmed' ? 'bg-blue-100 text-blue-700' : v.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {VIEWING_STATUS_LABEL[v.status] ?? v.status}
                    </span>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent"><MoreHorizontal className="h-3.5 w-3.5" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditViewingDialog(v)}><Pencil className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => deleteViewing.mutate(v.id)}><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Compliance ────────────────────────────────────────────────────────── */}
        <TabsContent value="compliance" className="mt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Compliance Certificates</p>
                <p className="text-xs text-muted-foreground mt-0.5">Track gas safety, EICR, EPC and other legal certificates — alerts when expiring within 90 days</p>
              </div>
              <Button size="sm" onClick={() => openComplianceDialog()}><Plus className="h-3.5 w-3.5 mr-1.5" />Add / Update</Button>
            </div>
            {compliance.length === 0 ? (
              <div className="py-10 text-center">
                <Shield className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No compliance records — add certificates to track expiry</p>
                <p className="text-xs text-muted-foreground mt-1">Gas Safety (annual), EICR (5yr), EPC (10yr), HMO Licence (5yr) etc.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {compliance.map((c: any) => (
                  <ComplianceRow key={c.id} item={c} onEdit={() => openComplianceDialog(c)} onDelete={() => deleteCompliance.mutate(c.id)} />
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Tenancies ─────────────────────────────────────────────────────────── */}
        <TabsContent value="tenancies" className="mt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <p className="text-sm font-semibold">Tenancy History</p>
              <Button size="sm" onClick={openNewTenancy}><Plus className="h-3.5 w-3.5 mr-1.5" />New Tenancy</Button>
            </div>
            {tenancies.length === 0 ? <p className="text-center text-sm text-muted-foreground py-10">No tenancy records</p> : (
              <div className="divide-y divide-border">
                {tenancies.map((t: any) => (
                  <div key={t.id} className="flex items-center gap-4 px-5 py-4">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <FileText className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{t.tenancyType} Tenancy</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${t.status === 'active' ? 'bg-green-100 text-green-700' : t.status === 'notice_given' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>{t.status.replace('_',' ')}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {fmtDate(t.startDate)} — {t.endDate ? fmtDate(t.endDate) : 'Ongoing'} · {fmtGBP(t.rentPcm, true)}
                      </p>
                      {t.depositScheme && <p className="text-xs text-muted-foreground">Deposit: {fmtGBP(t.depositAmount)} · {t.depositScheme}{t.depositRef ? ` · ${t.depositRef}` : ''}</p>}
                      {t.notes && <p className="text-xs text-muted-foreground mt-0.5">{t.notes}</p>}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent"><MoreHorizontal className="h-3.5 w-3.5" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditTenancyDialog(t)}><Pencil className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => deleteTenancy.mutate(t.id)}><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Maintenance ───────────────────────────────────────────────────────── */}
        <TabsContent value="maintenance" className="mt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Maintenance & Repairs</p>
                <p className="text-xs text-muted-foreground mt-0.5">{openMaint.length > 0 ? `${openMaint.length} open issue${openMaint.length > 1 ? 's' : ''}` : 'No open issues'} · {maintenances.filter((m: any) => m.status === 'completed').length} completed</p>
              </div>
              <Button size="sm" onClick={openNewMaint}><Plus className="h-3.5 w-3.5 mr-1.5" />Log Issue</Button>
            </div>
            {maintenances.length === 0 ? <p className="text-center text-sm text-muted-foreground py-10">No maintenance records</p> : (
              <div className="divide-y divide-border">
                {maintenances.map((m: any) => (
                  <div key={m.id} className="flex items-start gap-3 px-5 py-4">
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${['emergency','urgent'].includes(m.priority) ? 'bg-red-100' : m.priority === 'high' ? 'bg-orange-100' : m.priority === 'medium' ? 'bg-yellow-100' : 'bg-gray-100'}`}>
                      <Wrench className={`h-4 w-4 ${['emergency','urgent'].includes(m.priority) ? 'text-red-600' : m.priority === 'high' ? 'text-orange-600' : m.priority === 'medium' ? 'text-yellow-600' : 'text-gray-500'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium">{m.title}</p>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${PRIORITY_COLOR[m.priority]}`}>{m.priority}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${['completed','closed'].includes(m.status) ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>{MAINT_STATUS_LABEL[m.status] ?? m.status}</span>
                      </div>
                      {m.description && <p className="text-xs text-muted-foreground mt-0.5">{m.description}</p>}
                      <p className="text-xs text-muted-foreground mt-1">
                        Reported {fmtDate(m.reportedAt)}{m.category ? ` · ${m.category}` : ''}{m.contractor ? ` · ${m.contractor}` : ''}{m.estimatedCost ? ` · Est. ${fmtGBP(m.estimatedCost)}` : ''}{m.scheduledDate ? ` · Scheduled ${fmtDate(m.scheduledDate)}` : ''}
                      </p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent"><MoreHorizontal className="h-3.5 w-3.5" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditMaintDialog(m)}><Pencil className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => deleteMaintenance.mutate(m.id)}><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Complaints ────────────────────────────────────────────────────────── */}
        <TabsContent value="complaints" className="mt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Complaints</p>
                <p className="text-xs text-muted-foreground mt-0.5">{openComplaints.length > 0 ? `${openComplaints.length} open` : 'No open complaints'} · {complaints.filter((c: any) => ['resolved','closed'].includes(c.status)).length} resolved</p>
              </div>
              <Button size="sm" onClick={openNewComplaint}><Plus className="h-3.5 w-3.5 mr-1.5" />Log Complaint</Button>
            </div>
            {complaints.length === 0 ? <p className="text-center text-sm text-muted-foreground py-10">No complaints logged</p> : (
              <div className="divide-y divide-border">
                {complaints.map((c: any) => (
                  <div key={c.id} className="flex items-start gap-3 px-5 py-4">
                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5 ${c.priority === 'urgent' ? 'bg-red-100' : c.priority === 'high' ? 'bg-orange-100' : 'bg-yellow-100'}`}>
                      <MessageSquare className={`h-4 w-4 ${c.priority === 'urgent' ? 'text-red-600' : c.priority === 'high' ? 'text-orange-600' : 'text-yellow-600'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium">{c.title}</p>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${PRIORITY_COLOR[c.priority]}`}>{c.priority}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded-full ${['resolved','closed'].includes(c.status) ? 'bg-green-100 text-green-700' : c.status === 'escalated' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{COMPLAINT_STATUS_LABEL[c.status] ?? c.status}</span>
                      </div>
                      {c.description && <p className="text-xs text-muted-foreground mt-0.5">{c.description}</p>}
                      <p className="text-xs text-muted-foreground mt-1">
                        Reported {fmtDate(c.reportedAt)}{c.category ? ` · ${c.category}` : ''}{c.targetResolutionDate ? ` · Target ${fmtDate(c.targetResolutionDate)}` : ''}
                      </p>
                      {c.resolution && <p className="text-xs text-green-700 mt-1 bg-green-50 px-2 py-1 rounded">Resolution: {c.resolution}</p>}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger className="h-7 w-7 flex items-center justify-center rounded hover:bg-accent"><MoreHorizontal className="h-3.5 w-3.5" /></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEditComplaintDialog(c)}><Pencil className="h-4 w-4 mr-2" />Edit</DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => deleteComplaint.mutate(c.id)}><Trash2 className="h-4 w-4 mr-2" />Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* ── Financial ─────────────────────────────────────────────────────────── */}
        <TabsContent value="financial" className="mt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-card p-5 space-y-3">
              <p className="text-sm font-semibold flex items-center gap-2"><Banknote className="h-4 w-4 text-primary" />Pricing</p>
              <div className="space-y-2">
                {property.askingPrice && <div className="flex justify-between text-sm"><span className="text-muted-foreground">Asking price</span><span className="font-semibold">{fmtGBP(property.askingPrice)}</span></div>}
                {property.rentPcm && <div className="flex justify-between text-sm"><span className="text-muted-foreground">Monthly rent</span><span className="font-semibold">{fmtGBP(property.rentPcm)}</span></div>}
                {property.rentPcm && <div className="flex justify-between text-sm"><span className="text-muted-foreground">Annual rent</span><span className="font-semibold">{fmtGBP(property.rentPcm * 12)}</span></div>}
                {property.serviceCharge && <div className="flex justify-between text-sm"><span className="text-muted-foreground">Service charge</span><span className="font-semibold">{fmtGBP(property.serviceCharge)} pa</span></div>}
                {property.groundRent && <div className="flex justify-between text-sm"><span className="text-muted-foreground">Ground rent</span><span className="font-semibold">{fmtGBP(property.groundRent)} pa</span></div>}
                {!property.askingPrice && !property.rentPcm && <p className="text-sm text-muted-foreground">No pricing set — edit property to add</p>}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-card p-5 space-y-3">
              <p className="text-sm font-semibold flex items-center gap-2"><Activity className="h-4 w-4 text-primary" />Maintenance Costs</p>
              <div className="space-y-2">
                {maintenances.filter((m: any) => m.estimatedCost || m.actualCost).map((m: any) => (
                  <div key={m.id} className="flex justify-between text-sm">
                    <span className="text-muted-foreground truncate max-w-[150px]">{m.title}</span>
                    <span className={`font-medium ${m.actualCost ? 'text-foreground' : 'text-muted-foreground'}`}>{fmtGBP(m.actualCost ?? m.estimatedCost)}{!m.actualCost ? ' est.' : ''}</span>
                  </div>
                ))}
                {maintenances.filter((m: any) => m.estimatedCost || m.actualCost).length === 0 && <p className="text-sm text-muted-foreground">No cost records yet</p>}
                {maintenances.filter((m: any) => m.actualCost).length > 0 && (
                  <div className="flex justify-between text-sm font-semibold pt-2 border-t border-border">
                    <span>Total actual</span>
                    <span>{fmtGBP(maintenances.reduce((sum: number, m: any) => sum + (m.actualCost ?? 0), 0))}</span>
                  </div>
                )}
              </div>
            </div>
            {activeTenancy && (
              <div className="rounded-xl border border-border bg-card p-5 space-y-3 sm:col-span-2">
                <p className="text-sm font-semibold flex items-center gap-2"><FileText className="h-4 w-4 text-primary" />Active Tenancy Summary</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div><p className="text-xs text-muted-foreground">Type</p><p className="text-sm font-medium">{activeTenancy.tenancyType}</p></div>
                  <div><p className="text-xs text-muted-foreground">Monthly rent</p><p className="text-sm font-bold text-primary">{fmtGBP(activeTenancy.rentPcm)}</p></div>
                  <div><p className="text-xs text-muted-foreground">Deposit</p><p className="text-sm font-medium">{fmtGBP(activeTenancy.depositAmount)}</p></div>
                  <div><p className="text-xs text-muted-foreground">Deposit scheme</p><p className="text-sm font-medium">{activeTenancy.depositScheme ?? '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Start</p><p className="text-sm font-medium">{fmtDate(activeTenancy.startDate)}</p></div>
                  <div><p className="text-xs text-muted-foreground">End</p><p className="text-sm font-medium">{activeTenancy.endDate ? fmtDate(activeTenancy.endDate) : 'Periodic'}</p></div>
                  {activeTenancy.depositRef && <div><p className="text-xs text-muted-foreground">Deposit ref</p><p className="text-sm font-medium">{activeTenancy.depositRef}</p></div>}
                </div>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* ── Edit Property Dialog ──────────────────────────────────────────────────── */}
      <Dialog open={showEditProp} onOpenChange={o => !o && setShowEditProp(false)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Property</DialogTitle></DialogHeader>
          <form onSubmit={handleUpdateProp} className="space-y-4 pt-2">
            {editPropErr && <ErrBanner msg={editPropErr} />}
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5"><Label>Address line 1 *</Label><Input value={editForm.addressLine1 ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, addressLine1: e.target.value }))} required /></div>
              <div className="space-y-1.5"><Label>Address line 2</Label><Input value={editForm.addressLine2 ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, addressLine2: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>City *</Label><Input value={editForm.city ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, city: e.target.value }))} required /></div>
              <div className="space-y-1.5"><Label>County</Label><Input value={editForm.county ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, county: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Postcode *</Label><Input value={editForm.postcode ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, postcode: e.target.value.toUpperCase() }))} required /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5"><Label>Type</Label><Select value={editForm.propertyType} onValueChange={v => setEditForm((p: any) => ({ ...p, propertyType: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(TYPE_LABEL).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Status</Label><Select value={editForm.status} onValueChange={v => setEditForm((p: any) => ({ ...p, status: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(STATUS_LABEL).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Bedrooms</Label><Input type="number" min="0" value={editForm.bedrooms ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, bedrooms: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Bathrooms</Label><Input type="number" min="0" value={editForm.bathrooms ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, bathrooms: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Asking price (£)</Label><Input type="number" min="0" value={editForm.askingPrice ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, askingPrice: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Rent pcm (£)</Label><Input type="number" min="0" value={editForm.rentPcm ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, rentPcm: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Available from</Label><Input type="date" value={editForm.availableFrom ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, availableFrom: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Service charge (£ pa)</Label><Input type="number" min="0" value={editForm.serviceCharge ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, serviceCharge: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Ground rent (£ pa)</Label><Input type="number" min="0" value={editForm.groundRent ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, groundRent: e.target.value }))} /></div>
            </div>
            <div className="space-y-1.5"><Label>Description</Label><textarea className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none" rows={3} value={editForm.description ?? ''} onChange={e => setEditForm((p: any) => ({ ...p, description: e.target.value }))} /></div>
            <div className="flex items-center gap-2"><input type="checkbox" id="feat" checked={editForm.isFeatured ?? false} onChange={e => setEditForm((p: any) => ({ ...p, isFeatured: e.target.checked }))} /><Label htmlFor="feat">Featured property</Label></div>
            <div className="flex justify-end gap-3 pt-2"><Button type="button" variant="outline" onClick={() => setShowEditProp(false)}>Cancel</Button><Button type="submit" disabled={updateProp.isPending}>{updateProp.isPending ? 'Saving...' : 'Save changes'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Viewing Dialog ────────────────────────────────────────────────────────── */}
      <Dialog open={showViewing} onOpenChange={o => !o && setShowViewing(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editViewing ? 'Edit Viewing' : 'Schedule Viewing'}</DialogTitle></DialogHeader>
          <form onSubmit={submitViewing} className="space-y-4 pt-2">
            {viewingErr && <ErrBanner msg={viewingErr} />}
            <div className="space-y-1.5"><Label>Date & time *</Label><Input type="datetime-local" value={viewingForm.scheduledAt} onChange={e => setViewingForm(p => ({ ...p, scheduledAt: e.target.value }))} required /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Duration (mins)</Label><Input type="number" min="15" step="15" value={viewingForm.durationMins} onChange={e => setViewingForm(p => ({ ...p, durationMins: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={viewingForm.status} onValueChange={v => setViewingForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(VIEWING_STATUS_LABEL).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5"><Label>Notes</Label><Input value={viewingForm.notes} onChange={e => setViewingForm(p => ({ ...p, notes: e.target.value }))} placeholder="Any notes..." /></div>
            {editViewing && <div className="space-y-1.5"><Label>Feedback (post-viewing)</Label><Input value={viewingForm.feedback} onChange={e => setViewingForm(p => ({ ...p, feedback: e.target.value }))} placeholder="Applicant feedback..." /></div>}
            <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setShowViewing(false)}>Cancel</Button><Button type="submit" disabled={createViewing.isPending || updateViewing.isPending}>{editViewing ? 'Save' : 'Schedule'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Compliance Dialog ─────────────────────────────────────────────────────── */}
      <Dialog open={showCompliance} onOpenChange={o => !o && setShowCompliance(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add / Update Compliance Certificate</DialogTitle></DialogHeader>
          <form onSubmit={submitCompliance} className="space-y-4 pt-2">
            {complianceErr && <ErrBanner msg={complianceErr} />}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Certificate type *</Label>
                <Select value={complianceForm.type} onValueChange={v => setComplianceForm((p: any) => ({ ...p, type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{COMPLIANCE_TYPES.map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={complianceForm.status} onValueChange={v => setComplianceForm((p: any) => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {['valid','expired','expiring_soon','pending','not_applicable','unknown'].map(s => <SelectItem key={s} value={s}>{s.replace('_',' ')}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Issue date</Label><Input type="date" value={complianceForm.issuedAt} onChange={e => setComplianceForm((p: any) => ({ ...p, issuedAt: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Expiry date</Label><Input type="date" value={complianceForm.expiresAt} onChange={e => setComplianceForm((p: any) => ({ ...p, expiresAt: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Certificate number</Label><Input value={complianceForm.certNumber} onChange={e => setComplianceForm((p: any) => ({ ...p, certNumber: e.target.value }))} placeholder="GS123456" /></div>
              <div className="space-y-1.5"><Label>Cost (£)</Label><Input type="number" min="0" value={complianceForm.cost} onChange={e => setComplianceForm((p: any) => ({ ...p, cost: e.target.value }))} placeholder="120" /></div>
              <div className="space-y-1.5"><Label>Contractor</Label><Input value={complianceForm.contractor} onChange={e => setComplianceForm((p: any) => ({ ...p, contractor: e.target.value }))} placeholder="ABC Gas Services" /></div>
              <div className="space-y-1.5"><Label>Contractor phone</Label><Input value={complianceForm.contractorPhone} onChange={e => setComplianceForm((p: any) => ({ ...p, contractorPhone: e.target.value }))} placeholder="07700 900000" /></div>
            </div>
            <div className="space-y-1.5"><Label>Notes</Label><Input value={complianceForm.notes} onChange={e => setComplianceForm((p: any) => ({ ...p, notes: e.target.value }))} /></div>
            <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setShowCompliance(false)}>Cancel</Button><Button type="submit" disabled={upsertCompliance.isPending}>Save</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Maintenance Dialog ────────────────────────────────────────────────────── */}
      <Dialog open={showMaint} onOpenChange={o => !o && setShowMaint(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editMaint ? 'Edit Issue' : 'Log Maintenance Issue'}</DialogTitle></DialogHeader>
          <form onSubmit={submitMaintenance} className="space-y-4 pt-2">
            {maintErr && <ErrBanner msg={maintErr} />}
            <div className="space-y-1.5"><Label>Title *</Label><Input value={maintForm.title} onChange={e => setMaintForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Boiler not working" required /></div>
            <div className="space-y-1.5"><Label>Description</Label><textarea className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none" rows={2} value={maintForm.description} onChange={e => setMaintForm(p => ({ ...p, description: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Category</Label>
                <Select value={maintForm.category || '_none'} onValueChange={v => setMaintForm(p => ({ ...p, category: v === '_none' ? '' : v }))}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent><SelectItem value="_none">None</SelectItem>{MAINT_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Priority</Label>
                <Select value={maintForm.priority} onValueChange={v => setMaintForm(p => ({ ...p, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['low','medium','high','urgent','emergency'].map(p => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={maintForm.status} onValueChange={v => setMaintForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(MAINT_STATUS_LABEL).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Est. cost (£)</Label><Input type="number" min="0" value={maintForm.estimatedCost} onChange={e => setMaintForm(p => ({ ...p, estimatedCost: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Contractor</Label><Input value={maintForm.contractor} onChange={e => setMaintForm(p => ({ ...p, contractor: e.target.value }))} placeholder="ABC Plumbing" /></div>
              <div className="space-y-1.5"><Label>Contractor phone</Label><Input value={maintForm.contractorPhone} onChange={e => setMaintForm(p => ({ ...p, contractorPhone: e.target.value }))} /></div>
              <div className="col-span-2 space-y-1.5"><Label>Scheduled date</Label><Input type="date" value={maintForm.scheduledDate} onChange={e => setMaintForm(p => ({ ...p, scheduledDate: e.target.value }))} /></div>
            </div>
            <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setShowMaint(false)}>Cancel</Button><Button type="submit" disabled={createMaintenance.isPending || updateMaintenance.isPending}>{editMaint ? 'Save' : 'Log Issue'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Complaint Dialog ──────────────────────────────────────────────────────── */}
      <Dialog open={showComplaint} onOpenChange={o => !o && setShowComplaint(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editComplaint ? 'Edit Complaint' : 'Log Complaint'}</DialogTitle></DialogHeader>
          <form onSubmit={submitComplaint} className="space-y-4 pt-2">
            {complaintErr && <ErrBanner msg={complaintErr} />}
            <div className="space-y-1.5"><Label>Title *</Label><Input value={complaintForm.title} onChange={e => setComplaintForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Noise from neighbours" required /></div>
            <div className="space-y-1.5"><Label>Description</Label><textarea className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none" rows={2} value={complaintForm.description} onChange={e => setComplaintForm(p => ({ ...p, description: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Category</Label>
                <Select value={complaintForm.category || '_none'} onValueChange={v => setComplaintForm(p => ({ ...p, category: v === '_none' ? '' : v }))}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent><SelectItem value="_none">None</SelectItem>{COMPLAINT_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Priority</Label>
                <Select value={complaintForm.priority} onValueChange={v => setComplaintForm(p => ({ ...p, priority: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{['low','medium','high','urgent'].map(p => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={complaintForm.status} onValueChange={v => setComplaintForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(COMPLAINT_STATUS_LABEL).map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Target resolution</Label><Input type="date" value={complaintForm.targetResolutionDate} onChange={e => setComplaintForm(p => ({ ...p, targetResolutionDate: e.target.value }))} /></div>
            </div>
            <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setShowComplaint(false)}>Cancel</Button><Button type="submit" disabled={createComplaint.isPending || updateComplaint.isPending}>{editComplaint ? 'Save' : 'Log Complaint'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Tenancy Dialog ────────────────────────────────────────────────────────── */}
      <Dialog open={showTenancy} onOpenChange={o => !o && setShowTenancy(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editTenancy ? 'Edit Tenancy' : 'New Tenancy'}</DialogTitle></DialogHeader>
          <form onSubmit={submitTenancy} className="space-y-4 pt-2">
            {tenancyErr && <ErrBanner msg={tenancyErr} />}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Type</Label>
                <Select value={tenancyForm.tenancyType} onValueChange={v => setTenancyForm(p => ({ ...p, tenancyType: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="AST">AST</SelectItem><SelectItem value="Periodic">Periodic</SelectItem><SelectItem value="Commercial">Commercial</SelectItem><SelectItem value="HMO">HMO</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={tenancyForm.status} onValueChange={v => setTenancyForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="pending">Pending</SelectItem><SelectItem value="active">Active</SelectItem><SelectItem value="notice_given">Notice Given</SelectItem><SelectItem value="ended">Ended</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Start date *</Label><Input type="date" value={tenancyForm.startDate} onChange={e => setTenancyForm(p => ({ ...p, startDate: e.target.value }))} required /></div>
              <div className="space-y-1.5"><Label>End date</Label><Input type="date" value={tenancyForm.endDate} onChange={e => setTenancyForm(p => ({ ...p, endDate: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Rent pcm (£) *</Label><Input type="number" min="0" value={tenancyForm.rentPcm} onChange={e => setTenancyForm(p => ({ ...p, rentPcm: e.target.value }))} required /></div>
              <div className="space-y-1.5"><Label>Deposit (£)</Label><Input type="number" min="0" value={tenancyForm.depositAmount} onChange={e => setTenancyForm(p => ({ ...p, depositAmount: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Deposit scheme</Label>
                <Select value={tenancyForm.depositScheme || '_none'} onValueChange={v => setTenancyForm(p => ({ ...p, depositScheme: v === '_none' ? '' : v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent><SelectItem value="_none">None</SelectItem><SelectItem value="DPS">DPS</SelectItem><SelectItem value="MyDeposits">MyDeposits</SelectItem><SelectItem value="TDS">TDS</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Deposit ref</Label><Input value={tenancyForm.depositRef} onChange={e => setTenancyForm(p => ({ ...p, depositRef: e.target.value }))} placeholder="DPS123456" /></div>
            </div>
            <div className="space-y-1.5"><Label>Notes</Label><Input value={tenancyForm.notes} onChange={e => setTenancyForm(p => ({ ...p, notes: e.target.value }))} /></div>
            <div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => setShowTenancy(false)}>Cancel</Button><Button type="submit" disabled={createTenancy.isPending || updateTenancy.isPending}>{editTenancy ? 'Save' : 'Create Tenancy'}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

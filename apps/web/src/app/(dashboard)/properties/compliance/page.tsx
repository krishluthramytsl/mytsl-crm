'use client';

import { useComplianceDashboard, usePropertyCompliance, useUpsertCompliance, useDeleteCompliance } from '@/hooks/useProperties';
import { Shield, AlertTriangle, CheckCircle2, Clock, XCircle, ChevronRight } from 'lucide-react';
import Link from 'next/link';

function fmtDate(d?: string | null) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
function daysUntil(d?: string | null) {
  if (!d) return null;
  return Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
}

const COMPLIANCE_LABEL: Record<string, string> = {
  gas_safety: 'Gas Safety', eicr: 'EICR', epc: 'EPC', hmo_licence: 'HMO Licence',
  fire_safety_risk: 'Fire Safety Risk', legionella: 'Legionella', pat_testing: 'PAT Testing',
  asbestos: 'Asbestos', deposit_protection: 'Deposit Protection',
};

export default function ComplianceDashboardPage() {
  const { data, isLoading } = useComplianceDashboard();

  if (isLoading) return <div className="py-16 text-center text-sm text-muted-foreground">Loading compliance data...</div>;

  const stats = [
    { label: 'Expired', value: data?.expired ?? 0, icon: XCircle, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' },
    { label: 'Expiring Soon', value: data?.expiringSoon ?? 0, icon: AlertTriangle, color: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-200' },
    { label: 'Valid', value: data?.valid ?? 0, icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' },
    { label: 'Unknown / Pending', value: data?.unknown ?? 0, icon: Clock, color: 'text-gray-500', bg: 'bg-gray-50', border: 'border-gray-200' },
  ];

  const urgent = data?.urgent ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Compliance Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Certificate expiry tracking across your portfolio</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color, bg, border }) => (
          <div key={label} className={`rounded-xl border ${border} ${bg} p-4 flex items-center gap-3`}>
            <div className={`h-10 w-10 rounded-lg bg-white flex items-center justify-center flex-shrink-0 shadow-sm`}>
              <Icon className={`h-5 w-5 ${color}`} />
            </div>
            <div>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Urgent items */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="text-sm font-semibold">Action Required (expiring within 90 days or already expired)</h2>
        </div>
        {urgent.length === 0 ? (
          <div className="py-12 text-center">
            <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">All compliance records are valid</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {urgent.map((item: any) => {
              const days = daysUntil(item.expiresAt);
              const isExpired = days !== null && days < 0;
              return (
                <div key={item.id} className="flex items-center gap-4 px-5 py-3.5">
                  <div className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 ${isExpired ? 'bg-red-100' : 'bg-yellow-100'}`}>
                    <Shield className={`h-4 w-4 ${isExpired ? 'text-red-600' : 'text-yellow-600'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{COMPLIANCE_LABEL[item.type] ?? item.type}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.property?.addressLine1}, {item.property?.postcode} ·{' '}
                      {item.expiresAt ? (isExpired ? `Expired ${fmtDate(item.expiresAt)}` : `Expires ${fmtDate(item.expiresAt)}`) : 'No expiry date set'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {days !== null && (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isExpired ? 'bg-red-100 text-red-700' : days <= 30 ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {isExpired ? `${Math.abs(days)}d overdue` : `${days}d left`}
                      </span>
                    )}
                    <Link href={`/properties/${item.propertyId}`} className="text-xs text-primary hover:underline flex items-center gap-0.5">
                      View <ChevronRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Compliance type guide */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold mb-4">Certificate Renewal Guide</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          {[
            { type: 'Gas Safety', freq: 'Annual (12 months)', law: 'Gas Safety Regulations 1998' },
            { type: 'EICR', freq: 'Every 5 years (or change of tenancy)', law: 'Electrical Safety Standards 2020' },
            { type: 'EPC', freq: 'Every 10 years (min. Band E)', law: 'Energy Performance of Buildings 2012' },
            { type: 'HMO Licence', freq: 'Every 5 years (mandatory HMOs)', law: 'Housing Act 2004' },
            { type: 'Fire Safety Risk', freq: 'Annual review recommended', law: 'Regulatory Reform (Fire Safety) Order 2005' },
            { type: 'Legionella', freq: 'Every 2 years', law: 'Health & Safety at Work Act 1974' },
            { type: 'PAT Testing', freq: 'Annual (furnished properties)', law: 'Landlord & Tenant Act 1985' },
            { type: 'Deposit Protection', freq: '30 days from receipt', law: 'Housing Act 2004 s.213' },
          ].map(({ type, freq, law }) => (
            <div key={type} className="flex flex-col gap-0.5 py-2 border-b border-border last:border-0">
              <p className="font-medium text-foreground">{type}</p>
              <p className="text-xs text-primary">{freq}</p>
              <p className="text-xs text-muted-foreground">{law}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

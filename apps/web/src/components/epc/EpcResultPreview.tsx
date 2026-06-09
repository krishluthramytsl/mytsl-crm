'use client';

import { useRef } from 'react';
import { Download, ExternalLink, Save } from 'lucide-react';
import { toast } from 'sonner';
import { EpcAssessmentSections } from '@/components/epc/EpcAssessmentSections';
import { EpcEnergyRatingGraph } from '@/components/epc/EpcEnergyRatingGraph';
import { EpcStatusBadge } from '@/components/epc/EpcStatusBadge';
import { formatDate } from '@/lib/epc-date-utils';

type EpcRecord = {
  address?: string | null;
  address1?: string | null; address2?: string | null; address3?: string | null;
  town?: string | null; county?: string | null; postcode?: string | null;
  uprn?: string | null; lmkKey?: string | null; certificateNumber?: string | null;
  propertyType?: string | null; builtForm?: string | null; totalFloorArea?: number | null;
  currentEnergyRating?: string | null; currentEnergyScore?: number | null;
  potentialEnergyRating?: string | null; potentialEnergyScore?: number | null;
  lodgementDate?: string | Date | null; inspectionDate?: string | Date | null;
  validUntil?: string | Date | null; assessmentDate?: string | Date | null;
  certificateDate?: string | Date | null; assessmentType?: string | null;
  assessorName?: string | null; assessorTelephone?: string | null; assessorEmail?: string | null;
  accreditationScheme?: string | null; accreditationAssessorId?: string | null;
  accreditationTelephone?: string | null; accreditationEmail?: string | null;
  assessorDeclaration?: string | null;
  certificateUrl?: string | null;
  status?: string | null; source?: string | null;
  rawApiResponse?: unknown;
};

export function EpcResultPreview({
  record, onSave, saving,
}: {
  record: EpcRecord | null;
  onSave: () => void;
  saving: boolean;
}) {
  const graphRef = useRef<SVGSVGElement | null>(null);

  if (!record) {
    return (
      <div className="rounded-lg border bg-white p-6">
        <h2 className="font-semibold text-slate-950 mb-3">EPC Result Preview</h2>
        <div className="rounded-lg border border-dashed bg-slate-50 p-8 text-center text-sm text-muted-foreground">
          Select an address card to preview the full EPC certificate details.
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-white shadow-sm">
      <div className="p-5 border-b border-slate-100">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-950">Complete EPC Data</h2>
            <p className="mt-1 text-sm text-muted-foreground">{record.address}</p>
          </div>
          <EpcStatusBadge status={record.status} source={record.source} />
        </div>
      </div>
      <div className="p-5 space-y-5">
        <EpcEnergyRatingGraph
          svgRef={graphRef as React.Ref<SVGSVGElement>}
          currentRating={record.currentEnergyRating}
          currentScore={record.currentEnergyScore}
          potentialRating={record.potentialEnergyRating}
          potentialScore={record.potentialEnergyScore}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full address" value={record.address} className="sm:col-span-2" />
          <Field label="Address line 1" value={record.address1} />
          <Field label="Address line 2" value={record.address2} />
          <Field label="Address line 3" value={record.address3} />
          <Field label="Town" value={record.town} />
          <Field label="County" value={record.county} />
          <Field label="Postcode" value={record.postcode} />
          <Field label="Property type" value={record.propertyType} />
          <Field label="Built form" value={record.builtForm} />
          <Field label="Total floor area" value={record.totalFloorArea ? `${record.totalFloorArea} sq m` : null} />
          <Field label="Current rating" value={record.currentEnergyRating} />
          <Field label="Current score" value={record.currentEnergyScore} />
          <Field label="Potential rating" value={record.potentialEnergyRating} />
          <Field label="Potential score" value={record.potentialEnergyScore} />
          <Field label="Inspection date" value={formatDate(record.inspectionDate)} />
          <Field label="Lodgement date" value={formatDate(record.lodgementDate)} />
          <Field label="Valid until" value={formatDate(record.validUntil)} />
          <Field label="Certificate no." value={record.certificateNumber} />
          <Field label="LMK key" value={record.lmkKey} />
          <Field label="UPRN" value={record.uprn} />
        </div>

        <EpcAssessmentSections record={record} />

        {record.rawApiResponse !== undefined ? (
          <details className="rounded-md border bg-slate-50 px-3 py-2 text-sm">
            <summary className="cursor-pointer font-medium text-slate-900">Raw provider response</summary>
            <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words text-xs text-slate-700">
              {JSON.stringify(record.rawApiResponse, null, 2)}
            </pre>
          </details>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            onClick={() => downloadGraph(graphRef.current, record)}
            className="flex-1 flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Download className="h-4 w-4" />Download EPC
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            className="flex-1 flex items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save EPC Record'}
          </button>
          {record.certificateUrl ? (
            <a
              href={record.certificateUrl}
              target="_blank"
              rel="noreferrer"
              className="flex-1 flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ExternalLink className="h-4 w-4" />View Certificate
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, className }: { label: string; value?: string | number | null; className?: string }) {
  return (
    <div className={['rounded-md border bg-slate-50 px-3 py-2', className].filter(Boolean).join(' ')}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 min-h-5 break-words text-sm font-medium text-slate-900">
        {value === null || value === undefined || value === '' ? 'Not recorded' : value}
      </div>
    </div>
  );
}

async function downloadGraph(svg: SVGSVGElement | null, record: EpcRecord) {
  if (!svg) { toast.error('EPC graph is not ready to download.'); return; }
  try {
    const source = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Unable to render EPC graph.'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 1230; canvas.height = 752;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to create canvas.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    const anchor = document.createElement('a');
    anchor.href = canvas.toDataURL('image/png');
    anchor.download = `epc-${(record.postcode ?? record.certificateNumber ?? 'graph').replace(/\s+/g, '-').toLowerCase()}.png`;
    anchor.click();
  } catch (err) {
    toast.error(err instanceof Error ? err.message : 'Unable to download EPC graph.');
  }
}

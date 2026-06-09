'use client';

import { parseDate } from '@/lib/epc-date-utils';

type AssessmentRecord = {
  assessorName?: string | null;
  assessorTelephone?: string | null;
  assessorEmail?: string | null;
  accreditationScheme?: string | null;
  accreditationAssessorId?: string | null;
  accreditationTelephone?: string | null;
  accreditationEmail?: string | null;
  assessorDeclaration?: string | null;
  assessmentDate?: string | Date | null;
  certificateDate?: string | Date | null;
  assessmentType?: string | null;
  inspectionDate?: string | Date | null;
  lodgementDate?: string | Date | null;
};

function formatLongDate(value?: string | Date | null): string {
  const date = parseDate(value);
  if (!date) return 'Not recorded';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

function formatValue(value: string | number | Date | null | undefined): string | number {
  if (value === null || value === undefined || value === '') return 'Not recorded';
  if (value instanceof Date) return formatLongDate(value);
  return value;
}

function AssessmentPanel({
  title, description, tone, items,
}: {
  title: string;
  description: string;
  tone: 'emerald' | 'slate' | 'amber';
  items: Array<[string, string | number | Date | null | undefined]>;
}) {
  const toneClass =
    tone === 'emerald' ? 'border-emerald-200 bg-emerald-50/60' :
    tone === 'amber'   ? 'border-amber-200 bg-amber-50/60' :
                        'border-slate-200 bg-slate-50';
  return (
    <div className={`rounded-lg border p-4 shadow-sm ${toneClass}`}>
      <h3 className="text-base font-semibold text-slate-950">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
      <dl className="mt-4 space-y-3">
        {items.map(([label, value]) => (
          <div key={label} className="border-t border-slate-200 pt-3 first:border-t-0 first:pt-0">
            <dt className="text-xs font-semibold uppercase tracking-normal text-slate-500">{label}</dt>
            <dd className="mt-1 break-words text-sm font-semibold text-slate-950">{formatValue(value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function EpcAssessmentSections({ record }: { record: AssessmentRecord }) {
  return (
    <section className="grid gap-4 lg:grid-cols-3">
      <AssessmentPanel
        title="Contacting the assessor"
        description="If you are unhappy about the property energy assessment or certificate, contact the assessor who created it."
        tone="emerald"
        items={[
          ['Assessors name', record.assessorName],
          ['Telephone', record.assessorTelephone],
          ['Email', record.assessorEmail],
        ]}
      />
      <AssessmentPanel
        title="Contacting the accreditation scheme"
        description="If you are still unhappy after contacting the assessor, contact the assessor's accreditation scheme."
        tone="slate"
        items={[
          ['Accreditation scheme', record.accreditationScheme],
          ['Assessors ID', record.accreditationAssessorId],
          ['Telephone', record.accreditationTelephone],
          ['Email', record.accreditationEmail],
        ]}
      />
      <AssessmentPanel
        title="About this assessment"
        description="Assessment metadata from the official EPC certificate."
        tone="amber"
        items={[
          ['Assessors declaration', record.assessorDeclaration],
          ['Date of assessment', formatLongDate(record.assessmentDate ?? record.inspectionDate)],
          ['Date of certificate', formatLongDate(record.certificateDate ?? record.lodgementDate)],
          ['Type of assessment', record.assessmentType],
        ]}
      />
    </section>
  );
}

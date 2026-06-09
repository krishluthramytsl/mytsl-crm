import type { Lead } from './lead-types';

type ExportColumn = {
  label: string;
  type?: 'text' | 'url';
  value: (lead: Lead, index: number) => unknown;
};

function displayValue(value: unknown) {
  const text = String(value ?? '').trim();
  return text || 'Not available';
}

function normalizeUrl(value: unknown) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (/^(https?:|mailto:|tel:)/i.test(text)) return text;
  return `https://${text}`;
}

export const leadColumns: ExportColumn[] = [
  { label: 'Serial Number', value: (_lead, index) => index + 1 },
  { label: 'Name', value: (lead) => displayValue(lead.companyName) },
  { label: 'Lead Score', value: (lead) => lead.aiLeadScore },
  { label: 'Lead Temperature', value: (lead) => lead.leadTemperature },
  { label: 'Verification Status', value: (lead) => lead.verificationStatus },
  { label: 'Lead Source', value: (lead) => lead.leadSource },
  { label: 'Area', value: (lead) => displayValue(lead.city || lead.postcode) },
  { label: 'Address', value: (lead) => displayValue(lead.location) },
  { label: 'Distance (km)', value: (lead) => displayValue(lead.distanceKm == null ? '' : lead.distanceKm.toFixed(2)) },
  { label: 'Distance (miles)', value: (lead) => displayValue(lead.distanceMiles == null ? '' : lead.distanceMiles.toFixed(2)) },
  { label: 'Owner/Manager Name', value: (lead) => displayValue(lead.contactPersonName) },
  { label: 'Job Title', value: (lead) => displayValue(lead.contactPersonName ? 'Owner/Manager' : '') },
  { label: 'Official Email', value: (lead) => displayValue(lead.emailAddress) },
  { label: 'Contact Number', value: (lead) => displayValue(lead.phoneNumber) },
  { label: 'LinkedIn URL', type: 'url', value: (lead) => displayValue(normalizeUrl(lead.linkedInUrl)) },
  { label: 'Website', type: 'url', value: (lead) => displayValue(normalizeUrl(lead.websiteUrl)) },
  { label: 'Google Maps URL', type: 'url', value: (lead) => displayValue(normalizeUrl(lead.googleMapsUrl || lead.socialUrl)) },
  { label: 'Google Rating', value: (lead) => displayValue(lead.googleRating ? lead.googleRating.toFixed(1) : '') },
  { label: 'Review Count', value: (lead) => lead.reviewsCount },
  { label: 'Confidence Score', value: (lead) => lead.confidenceScore },
  { label: 'Last Updated', value: (lead) => lead.lastUpdatedTime },
];

function escapeCsv(value: unknown) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function escapeXml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function leadsToCsv(leads: Lead[]) {
  const header = leadColumns.map((column) => escapeCsv(column.label)).join(',');
  const rows = leads.map((lead, index) => leadColumns.map((column) => escapeCsv(column.value(lead, index))).join(','));
  return `﻿${[header, ...rows].join('\n')}`;
}

export function leadsToExcelXml(leads: Lead[]) {
  const header = leadColumns.map((column) => `<Cell><Data ss:Type="String">${escapeXml(column.label)}</Data></Cell>`).join('');
  const rows = leads
    .map(
      (lead, index) =>
        `<Row>${leadColumns
          .map((column) => {
            const value = column.value(lead, index);
            const href = column.type === 'url' && value !== 'Not available' ? String(value) : '';
            return `<Cell${href ? ` ss:HRef="${escapeXml(href)}"` : ''}><Data ss:Type="String">${escapeXml(value)}</Data></Cell>`;
          })
          .join('')}</Row>`
    )
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Worksheet ss:Name="Lead Intelligence">
  <Table><Row>${header}</Row>${rows}</Table>
 </Worksheet>
</Workbook>`;
}

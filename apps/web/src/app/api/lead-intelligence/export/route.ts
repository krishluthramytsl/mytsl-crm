import { NextRequest } from 'next/server';
import { leadsToCsv, leadsToExcelXml } from '@/lib/lead-export';
import type { Lead } from '@/lib/lead-types';

export async function POST(request: NextRequest) {
  const { leads, format } = (await request.json()) as { leads: Lead[]; format: 'csv' | 'xlsx' };
  const safeLeads = Array.isArray(leads) ? leads : [];

  if (format === 'xlsx') {
    return new Response(leadsToExcelXml(safeLeads), {
      headers: {
        'Content-Type': 'application/vnd.ms-excel; charset=utf-8',
        'Content-Disposition': 'attachment; filename=mytsl-crm-leads.xlsx',
      },
    });
  }

  return new Response(leadsToCsv(safeLeads), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename=mytsl-crm-leads.csv',
    },
  });
}

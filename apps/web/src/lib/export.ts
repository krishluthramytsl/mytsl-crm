import * as XLSX from 'xlsx';

function download(wb: XLSX.WorkBook, filename: string) {
  XLSX.writeFile(wb, `${filename}_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportLeads(leads: any[]) {
  const rows = leads.map((l) => ({
    'First Name':  l.firstName,
    'Last Name':   l.lastName,
    'Email':       l.email ?? '',
    'Phone':       l.phone ?? '',
    'Company':     l.company ?? '',
    'Title':       l.title ?? '',
    'Industry':    l.industry ?? '',
    'Status':      l.status,
    'Source':      l.source,
    'Score':       l.score,
    'Location':    l.location ?? '',
    'Country':     l.country ?? '',
    'Website':     l.website ?? '',
    'LinkedIn':    l.linkedinUrl ?? '',
    'Tags':        (l.tags ?? []).join(', '),
    'Notes':       l.notes ?? '',
    'Assigned To': l.assignedUser?.name ?? '',
    'Created':     new Date(l.createdAt).toLocaleDateString(),
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = Object.keys(rows[0] ?? {}).map(() => ({ wch: 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Leads');
  download(wb, 'leads');
}

export function exportDeals(deals: any[]) {
  const rows = deals.map((d) => ({
    'Title':          d.title,
    'Stage':          d.stage.replace('_', ' '),
    'Value':          Number(d.value),
    'Currency':       d.currency,
    'Probability %':  d.probability,
    'Lead':           `${d.lead?.firstName ?? ''} ${d.lead?.lastName ?? ''}`.trim(),
    'Company':        d.lead?.company ?? '',
    'Assigned To':    d.assignedUser?.name ?? '',
    'Expected Close': d.expectedCloseDate ? new Date(d.expectedCloseDate).toLocaleDateString() : '',
    'Created':        new Date(d.createdAt).toLocaleDateString(),
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = Object.keys(rows[0] ?? {}).map(() => ({ wch: 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Deals');
  download(wb, 'pipeline');
}

export function exportLeadsPDF(leads: any[]) {
  const rows = leads.map((l) => `
    <tr>
      <td>${l.firstName} ${l.lastName}</td>
      <td>${l.email ?? ''}</td>
      <td>${l.phone ?? ''}</td>
      <td>${l.company ?? ''}</td>
      <td>${l.title ?? ''}</td>
      <td>${l.status}</td>
      <td>${l.score}</td>
      <td>${l.source}</td>
      <td>${l.location ?? ''}</td>
      <td>${new Date(l.createdAt).toLocaleDateString()}</td>
    </tr>`).join('');

  const w = window.open('', '_blank')!;
  w.document.write(`<!DOCTYPE html><html><head><title>Leads Export</title><style>
    body{font-family:sans-serif;padding:32px;color:#111;font-size:12px}
    h1{font-size:18px;margin-bottom:4px}
    .meta{color:#666;font-size:11px;margin-bottom:20px}
    table{width:100%;border-collapse:collapse}
    th{background:#f4f4f5;padding:7px 10px;text-align:left;border-bottom:2px solid #e4e4e7;font-size:11px;font-weight:600;white-space:nowrap}
    td{padding:6px 10px;border-bottom:1px solid #f0f0f0;vertical-align:top}
    tr:hover td{background:#fafafa}
    @media print{button{display:none}body{padding:16px}}
  </style></head><body>
  <h1>Leads</h1>
  <div class="meta">Exported ${new Date().toLocaleString()} &nbsp;·&nbsp; ${leads.length} records</div>
  <table>
    <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Company</th><th>Title</th><th>Status</th><th>Score</th><th>Source</th><th>Location</th><th>Created</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <br><button onclick="window.print()" style="padding:8px 18px;background:#6366f1;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:13px">Print / Save as PDF</button>
  </body></html>`);
  w.document.close();
  w.focus();
}

export function exportDealsPDF(deals: any[]) {
  const rows = deals.map((d) => `
    <tr>
      <td>${d.title}</td>
      <td>${d.lead ? `${d.lead.firstName} ${d.lead.lastName}` : ''}</td>
      <td>${d.lead?.company ?? ''}</td>
      <td style="text-transform:capitalize">${d.stage.replace('_', ' ')}</td>
      <td style="text-align:right">${Number(d.value).toLocaleString()} ${d.currency}</td>
      <td style="text-align:right">${d.probability}%</td>
      <td>${d.assignedUser?.name ?? ''}</td>
      <td>${new Date(d.createdAt).toLocaleDateString()}</td>
    </tr>`).join('');

  const totalValue = deals.filter(d => d.stage !== 'closed_lost').reduce((s, d) => s + Number(d.value), 0);
  const wonValue   = deals.filter(d => d.stage === 'closed_won').reduce((s, d) => s + Number(d.value), 0);

  const w = window.open('', '_blank')!;
  w.document.write(`<!DOCTYPE html><html><head><title>Pipeline Export</title><style>
    body{font-family:sans-serif;padding:32px;color:#111;font-size:12px}
    h1{font-size:18px;margin-bottom:4px}
    .meta{color:#666;font-size:11px;margin-bottom:8px}
    .summary{display:flex;gap:32px;margin-bottom:20px}
    .stat{background:#f4f4f5;border-radius:8px;padding:10px 16px}
    .stat-label{font-size:10px;color:#888;font-weight:600;text-transform:uppercase}
    .stat-value{font-size:15px;font-weight:700;margin-top:2px}
    table{width:100%;border-collapse:collapse}
    th{background:#f4f4f5;padding:7px 10px;text-align:left;border-bottom:2px solid #e4e4e7;font-size:11px;font-weight:600}
    td{padding:6px 10px;border-bottom:1px solid #f0f0f0;vertical-align:top}
    @media print{button{display:none}body{padding:16px}}
  </style></head><body>
  <h1>Pipeline</h1>
  <div class="meta">Exported ${new Date().toLocaleString()}</div>
  <div class="summary">
    <div class="stat"><div class="stat-label">Total deals</div><div class="stat-value">${deals.length}</div></div>
    <div class="stat"><div class="stat-label">Pipeline value</div><div class="stat-value">${totalValue.toLocaleString()}</div></div>
    <div class="stat"><div class="stat-label">Won value</div><div class="stat-value">${wonValue.toLocaleString()}</div></div>
  </div>
  <table>
    <thead><tr><th>Title</th><th>Lead</th><th>Company</th><th>Stage</th><th style="text-align:right">Value</th><th style="text-align:right">Prob.</th><th>Assigned</th><th>Created</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <br><button onclick="window.print()" style="padding:8px 18px;background:#6366f1;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:13px">Print / Save as PDF</button>
  </body></html>`);
  w.document.close();
  w.focus();
}

export function exportEmailHistory(logs: any[]) {
  const rows = logs.map((l) => ({
    'To':         l.toEmail,
    'Lead':       l.lead ? `${l.lead.firstName} ${l.lead.lastName}` : '',
    'Company':    l.lead?.company ?? '',
    'Subject':    l.subject,
    'Status':     l.status,
    'Opened':     l.openedAt ? new Date(l.openedAt).toLocaleString() : '',
    'Clicked':    l.clickedAt ? new Date(l.clickedAt).toLocaleString() : '',
    'Sent At':    l.sentAt ? new Date(l.sentAt).toLocaleString() : '',
    'Created':    new Date(l.createdAt).toLocaleString(),
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = Object.keys(rows[0] ?? {}).map(() => ({ wch: 20 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Email History');
  download(wb, 'email_history');
}

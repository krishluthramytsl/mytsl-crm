// Popup script

interface LinkedInData {
  firstName: string;
  lastName: string;
  title?: string;
  company?: string;
  location?: string;
  linkedinUrl: string;
}

let linkedInData: LinkedInData | null = null;

function $(id: string): HTMLElement { return document.getElementById(id) as HTMLElement; }

function showMsg(id: string, text: string, type: 'success' | 'error') {
  const el = $(id);
  el.textContent = text;
  el.className = `msg ${type}`;
  setTimeout(() => { el.textContent = ''; el.className = 'msg'; }, 4000);
}

function setLoading(btnId: string, loading: boolean, label = 'Add to BD CRM') {
  const btn = $(btnId) as HTMLButtonElement;
  btn.disabled = loading;
  btn.textContent = loading ? 'Adding...' : label;
}

// ─── Settings ─────────────────────────────────────────────────────────────────
$('btn-settings').addEventListener('click', () => {
  const panel = $('settings-panel');
  panel.classList.toggle('hidden');
  if (!panel.classList.contains('hidden')) {
    chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (res) => {
      if (res?.success) {
        ($('input-api-url') as HTMLInputElement).value = res.data.apiUrl;
        ($('input-token') as HTMLInputElement).value = res.data.token;
      }
    });
  }
});

$('btn-save-settings').addEventListener('click', () => {
  const apiUrl = ($('input-api-url') as HTMLInputElement).value.trim() || 'http://localhost:4000';
  const token = ($('input-token') as HTMLInputElement).value.trim();
  chrome.runtime.sendMessage({ type: 'SAVE_SETTINGS', data: { apiUrl, token } }, (res) => {
    const msg = $('settings-msg');
    if (res?.success) {
      msg.textContent = '✓ Saved'; msg.className = 'msg success';
      setTimeout(() => { msg.textContent = ''; $('settings-panel').classList.add('hidden'); }, 1000);
    } else { msg.textContent = 'Failed'; msg.className = 'msg error'; }
  });
});

// ─── Parse LinkedIn data from page title (always reliable) ───────────────────
// LinkedIn title formats:
// "Krish Luthraa - Software Engineer at TechCorp | LinkedIn"
// "(1) Krish Luthraa - LinkedIn"
// "Krish Luthraa | LinkedIn"

function parseFromTitle(title: string, url: string): LinkedInData | null {
  const cleaned = title.replace(/^\(\d+\)\s*/, '').replace(/\s*[\|]\s*LinkedIn\s*$/i, '').replace(/\s*-\s*LinkedIn\s*$/i, '').trim();
  if (!cleaned || cleaned.length < 2) return null;

  const dashParts = cleaned.split(/\s*[-–]\s*/);
  const fullName = dashParts[0]?.trim() ?? '';
  const rest = dashParts.slice(1).join(' - ').trim();

  if (!fullName) return null;

  const nameParts = fullName.split(/\s+/);
  const firstName = nameParts[0] ?? fullName;
  const lastName = nameParts.slice(1).join(' ');

  let jobTitle: string | undefined;
  let company: string | undefined;

  if (rest) {
    if (rest.toLowerCase().includes(' at ')) {
      const atIdx = rest.toLowerCase().indexOf(' at ');
      jobTitle = rest.slice(0, atIdx).trim();
      company = rest.slice(atIdx + 4).trim();
    } else {
      jobTitle = rest;
    }
  }

  return { firstName, lastName, title: jobTitle, company, linkedinUrl: url.split('?')[0] ?? url };
}

async function loadLinkedInData() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab?.id || !tab.url?.includes('linkedin.com/in/')) {
    $('linkedin-panel').classList.add('hidden');
    $('generic-panel').classList.remove('hidden');
    return;
  }

  $('generic-panel').classList.add('hidden');
  $('linkedin-panel').classList.remove('hidden');
  $('preview-name').textContent = 'Reading...';

  const pageTitle = tab.title ?? '';
  const data = parseFromTitle(pageTitle, tab.url ?? '');

  if (data?.firstName) {
    linkedInData = data;
    $('preview-name').textContent = `${data.firstName} ${data.lastName}`.trim();
    $('preview-title').textContent = data.title ?? '—';
    ($('preview-company') as HTMLElement).textContent = data.company ? `🏢 ${data.company}` : '';
    ($('preview-location') as HTMLElement).textContent = '';

    chrome.runtime.sendMessage(
      { type: 'CHECK_DUPLICATE', data: { firstName: data.firstName, lastName: data.lastName } },
      (res) => { if (res?.data?.isDuplicate) $('duplicate-warning').classList.remove('hidden'); }
    );
  } else {
    // Fallback: parse name from URL slug e.g. /in/krish-luthraa
    const slug = tab.url?.match(/linkedin\.com\/in\/([^/?#]+)/)?.[1] ?? '';
    if (slug) {
      const name = slug.split('-').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const parts = name.split(' ');
      linkedInData = { firstName: parts[0] ?? name, lastName: parts.slice(1).join(' '), linkedinUrl: tab.url?.split('?')[0] ?? '' };
      $('preview-name').textContent = name;
      $('preview-title').textContent = 'Could not detect title';
      ($('preview-company') as HTMLElement).textContent = 'Edit after adding';
    } else {
      $('preview-name').textContent = 'Could not read page';
      $('preview-title').textContent = 'Reload the LinkedIn page and try again';
    }
  }
}

// ─── Add LinkedIn lead ────────────────────────────────────────────────────────
$('btn-add-lead').addEventListener('click', () => {
  if (!linkedInData) return;
  setLoading('btn-add-lead', true);
  chrome.runtime.sendMessage(
    {
      type: 'CREATE_LEAD',
      data: {
        firstName: linkedInData.firstName,
        lastName: linkedInData.lastName || '.',
        title: linkedInData.title,
        company: linkedInData.company,
        linkedinUrl: linkedInData.linkedinUrl,
        source: ($('select-source') as HTMLSelectElement).value,
        status: ($('select-status') as HTMLSelectElement).value,
      },
    },
    (res) => {
      setLoading('btn-add-lead', false);
      if (res?.success) {
        showMsg('add-msg', '✓ Lead added to BD CRM!', 'success');
        ($('btn-add-lead') as HTMLButtonElement).textContent = '✓ Added';
        ($('btn-add-lead') as HTMLButtonElement).disabled = true;
      } else {
        showMsg('add-msg', res?.error ?? 'Failed', 'error');
      }
    }
  );
});

// ─── Generic quick-add ────────────────────────────────────────────────────────
$('btn-add-generic').addEventListener('click', () => {
  const firstName = ($('g-first') as HTMLInputElement).value.trim();
  const email = ($('g-email') as HTMLInputElement).value.trim();
  const phone = ($('g-phone') as HTMLInputElement).value.trim();
  if (!firstName) { showMsg('generic-msg', 'First name is required', 'error'); return; }
  if (!email && !phone) { showMsg('generic-msg', 'Email or phone required', 'error'); return; }
  setLoading('btn-add-generic', true);
  chrome.runtime.sendMessage(
    { type: 'CREATE_LEAD', data: { firstName, lastName: ($('g-last') as HTMLInputElement).value.trim() || '.', email: email || undefined, phone: phone || undefined, company: ($('g-company') as HTMLInputElement).value.trim() || undefined, source: 'manual' } },
    (res) => {
      setLoading('btn-add-generic', false);
      if (res?.success) {
        showMsg('generic-msg', '✓ Lead added!', 'success');
        ['g-first','g-last','g-email','g-company','g-phone'].forEach(id => { ($(`${id}`) as HTMLInputElement).value = ''; });
      } else { showMsg('generic-msg', res?.error ?? 'Failed', 'error'); }
    }
  );
});

loadLinkedInData();

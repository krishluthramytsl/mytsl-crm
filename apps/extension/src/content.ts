// Runs on LinkedIn profile pages — extracts lead data and sends to popup

interface LinkedInData {
  firstName: string;
  lastName: string;
  title?: string;
  company?: string;
  location?: string;
  linkedinUrl: string;
}

function extractData(): LinkedInData | null {
  const url = window.location.href;
  if (!url.includes('linkedin.com/in/')) return null;

  // Name — try multiple selectors LinkedIn uses
  const nameSelectors = [
    'h1',
    '.text-heading-xlarge',
    '.pv-top-card--list li:first-child',
    '[data-generated-suggestion-target] h1',
  ];

  let fullName = '';
  for (const sel of nameSelectors) {
    const el = document.querySelector(sel);
    const text = el?.textContent?.trim();
    if (text && text.length > 1 && text.length < 80) {
      fullName = text;
      break;
    }
  }

  if (!fullName) return null;

  const nameParts = fullName.trim().split(/\s+/);
  const firstName = nameParts[0] ?? fullName;
  const lastName = nameParts.slice(1).join(' ');

  // Title — line below the name
  const titleSelectors = [
    '.text-body-medium.break-words',
    '.pv-top-card--list li:nth-child(2)',
    '[data-field="headline"]',
    '.ph5 .mt2 div:first-child',
  ];

  let title: string | undefined;
  for (const sel of titleSelectors) {
    const el = document.querySelector(sel);
    const text = el?.textContent?.trim();
    if (text && text !== fullName && text.length > 2 && text.length < 200) {
      title = text;
      break;
    }
  }

  // Company from "at Company" in title, or experience section
  let company: string | undefined;
  if (title?.toLowerCase().includes(' at ')) {
    company = title.split(/ at /i).pop()?.trim();
  }
  if (!company) {
    const expSelectors = [
      '.pv-entity__secondary-title',
      '.experience-item__subtitle',
      '.pvs-entity__caption-wrapper',
      'section[id*="experience"] span.t-14:not(.t-black--light)',
    ];
    for (const sel of expSelectors) {
      const el = document.querySelector(sel);
      const text = el?.textContent?.trim();
      if (text && text.length > 1) { company = text; break; }
    }
  }

  // Location
  const locationSelectors = [
    '.text-body-small.inline.t-black--light.break-words',
    '.pv-top-card--list .t-black--light',
    '[data-field="location"]',
    '.ph5 span.t-black--light',
  ];

  let location: string | undefined;
  for (const sel of locationSelectors) {
    const el = document.querySelector(sel);
    const text = el?.textContent?.trim();
    if (text && text.length > 2 && !text.includes('connection') && !text.includes('follower')) {
      location = text;
      break;
    }
  }

  return { firstName, lastName, title, company, location, linkedinUrl: url.split('?')[0] ?? url };
}

// Retry — LinkedIn loads content asynchronously with React
function extractWithRetry(retries = 10, delay = 700): Promise<LinkedInData | null> {
  return new Promise((resolve) => {
    let attempt = 0;
    function tryExtract() {
      const data = extractData();
      if (data || attempt >= retries) { resolve(data); return; }
      attempt++;
      setTimeout(tryExtract, delay);
    }
    tryExtract();
  });
}

// Listen for popup requesting data
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GET_LINKEDIN_DATA') {
    extractWithRetry().then((data) => sendResponse({ data }));
    return true; // must return true for async sendResponse
  }
});

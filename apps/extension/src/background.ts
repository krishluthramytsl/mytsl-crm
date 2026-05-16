// Service worker — handles API calls with stored auth token

interface StoredSettings {
  apiUrl: string;
  token: string;
}

async function getSettings(): Promise<StoredSettings> {
  const result = await chrome.storage.local.get(['apiUrl', 'token']);
  return {
    apiUrl: (result['apiUrl'] as string) || 'http://localhost:4000',
    token: (result['token'] as string) || '',
  };
}

async function apiRequest(path: string, method: string, body?: object) {
  const { apiUrl, token } = await getSettings();
  if (!token) throw new Error('Not authenticated. Please set your API token in extension settings.');

  const response = await fetch(`${apiUrl}/api/v1${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(err.error ?? 'API request failed');
  }

  return response.json();
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'CREATE_LEAD') {
    apiRequest('/leads', 'POST', message.data)
      .then((data) => sendResponse({ success: true, data }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true; // async
  }

  if (message.type === 'CHECK_DUPLICATE') {
    apiRequest('/ai/leads/check-duplicate', 'POST', message.data)
      .then((data) => sendResponse({ success: true, data }))
      .catch(() => sendResponse({ success: false, data: { isDuplicate: false } }));
    return true;
  }

  if (message.type === 'SAVE_SETTINGS') {
    chrome.storage.local.set(message.data)
      .then(() => sendResponse({ success: true }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (message.type === 'GET_SETTINGS') {
    getSettings()
      .then((settings) => sendResponse({ success: true, data: settings }))
      .catch(() => sendResponse({ success: false }));
    return true;
  }
});

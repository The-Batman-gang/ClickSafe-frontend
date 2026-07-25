// Service for detecting current active browser tab URL and listening to tab changes in Chrome Extension (MV3)

export async function getCurrentTabUrl(): Promise<string | null> {
  // 1. Check chrome.tabs API if running in Extension context
  if (typeof chrome !== 'undefined' && chrome.tabs && typeof chrome.tabs.query === 'function') {
    try {
      const tabs = await new Promise<chrome.tabs.Tab[]>((resolve) => {
        chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs1) => {
          if (tabs1 && tabs1.length > 0 && tabs1[0].url) {
            return resolve(tabs1);
          }
          chrome.tabs.query({ active: true, currentWindow: true }, (tabs2) => {
            resolve(tabs2 || []);
          });
        });
      });

      if (tabs && tabs[0] && tabs[0].url) {
        const url = tabs[0].url;
        if (isValidTabUrl(url)) {
          return url;
        }
      }
    } catch (err) {
      console.warn('[ClickSafe] Error querying chrome.tabs directly:', err);
    }
  }

  // 2. Fallback to background script message if direct tabs access is limited
  if (typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.sendMessage === 'function') {
    try {
      const response = await new Promise<{ url?: string }>((resolve) => {
        chrome.runtime.sendMessage({ type: 'GET_CURRENT_TAB_URL' }, (res) => {
          if (chrome.runtime.lastError) {
            resolve({});
          } else {
            resolve(res || {});
          }
        });
      });

      if (response && response.url && isValidTabUrl(response.url)) {
        return response.url;
      }
    } catch (err) {
      console.warn('[ClickSafe] Error messaging background script for URL:', err);
    }
  }

  // 3. Fallback to URL search parameters (e.g. ?target=https://...)
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const targetUrl = urlParams.get('target') || urlParams.get('url');
    if (targetUrl && isValidTabUrl(targetUrl)) {
      return targetUrl;
    }
  } catch {
    // Ignore URL parse errors
  }

  // 4. Fallback to document.referrer if loaded in an iframe on host page
  if (document.referrer && isValidTabUrl(document.referrer)) {
    return document.referrer;
  }

  // 5. If running in standard browser dev mode outside extension
  if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
    const origin = window.location.origin;
    if (!origin.includes('localhost') && !origin.includes('127.0.0.1')) {
      return window.location.href;
    }
  }

  return null;
}

/**
 * Validates if the detected URL is a standard web page suitable for backend scanning
 */
function isValidTabUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const lower = url.toLowerCase().trim();
  if (
    lower.startsWith('chrome://') ||
    lower.startsWith('chrome-extension://') ||
    lower.startsWith('edge://') ||
    lower.startsWith('about:') ||
    lower.startsWith('view-source:') ||
    lower.startsWith('devtools://')
  ) {
    return false;
  }
  return lower.startsWith('http://') || lower.startsWith('https://');
}

/**
 * Subscribe to tab activation and tab update events from background service worker
 */
export function subscribeToTabUrlChanges(onUrlChange: (newUrl: string) => void): () => void {
  if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.onMessage) {
    return () => {};
  }

  const messageListener = (message: any) => {
    if (message && message.type === 'TAB_URL_CHANGED' && message.url) {
      if (isValidTabUrl(message.url)) {
        onUrlChange(message.url);
      }
    }
  };

  try {
    chrome.runtime.onMessage.addListener(messageListener);
  } catch (err) {
    console.warn('[ClickSafe] Failed to attach chrome runtime listener:', err);
  }

  return () => {
    try {
      chrome.runtime.onMessage.removeListener(messageListener);
    } catch {
      // Ignore cleanup error
    }
  };
}

// ClickSafe Extension Service Worker (MV3)

const lastBroadcastUrls = new Map();

// Broadcast active tab URL changes when user switches tabs
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    if (tab && tab.url && isAnalyzableUrl(tab.url)) {
      if (lastBroadcastUrls.get(tab.id) === tab.url) return;
      lastBroadcastUrls.set(tab.id, tab.url);
      chrome.runtime.sendMessage({
        type: 'TAB_URL_CHANGED',
        url: tab.url,
        tabId: tab.id
      }).catch(() => {
        // Safe catch: popup/panel may not be open to receive message
      });
    }
  } catch (err) {
    console.debug('[ClickSafe SW] onActivated error:', err);
  }
});

// Broadcast active tab URL changes when a tab finishes loading or navigates
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active && tab.url && isAnalyzableUrl(tab.url)) {
    if (lastBroadcastUrls.get(tabId) === tab.url) return;
    lastBroadcastUrls.set(tabId, tab.url);
    chrome.runtime.sendMessage({
      type: 'TAB_URL_CHANGED',
      url: tab.url,
      tabId: tabId
    }).catch(() => {
      // Safe catch: popup/panel may not be open to receive message
    });
  }
});

// Direct message listener to retrieve active tab URL on request
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request && request.type === 'GET_CURRENT_TAB_URL') {
    chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
      if (tabs && tabs[0] && tabs[0].url) {
        sendResponse({ url: tabs[0].url });
      } else {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs2) => {
          sendResponse({ url: tabs2 && tabs2[0] ? tabs2[0].url : null });
        });
      }
    });
    return true; // Keep message channel open for asynchronous response
  }
});

function isAnalyzableUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const lower = url.toLowerCase();
  return (
    !lower.startsWith('chrome://') &&
    !lower.startsWith('chrome-extension://') &&
    !lower.startsWith('edge://') &&
    !lower.startsWith('about:') &&
    !lower.startsWith('view-source:')
  );
}

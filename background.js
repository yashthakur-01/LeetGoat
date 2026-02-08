chrome.runtime.onInstalled.addListener(async () => {
  const result = await chrome.storage.sync.get(['provider', 'geminiApiKey', 'openaiApiKey', 'apiKey']);
  const provider = result.provider || 'gemini';
  const hasApiKey = provider === 'openai' ? !!result.openaiApiKey : !!(result.geminiApiKey || result.apiKey);
  if (!hasApiKey) {
    chrome.runtime.openOptionsPage();
  }
});

chrome.action.onClicked.addListener(async (tab) => {
  const result = await chrome.storage.sync.get(['provider', 'geminiApiKey', 'openaiApiKey', 'apiKey']);
  const provider = result.provider || 'gemini';
  const hasApiKey = provider === 'openai' ? !!result.openaiApiKey : !!(result.geminiApiKey || result.apiKey);
  if (!hasApiKey) {
    chrome.runtime.openOptionsPage();
    return;
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'checkApiKey') {
    chrome.storage.sync.get(['provider', 'geminiApiKey', 'openaiApiKey', 'apiKey'], (result) => {
      const provider = result.provider || 'gemini';
      const apiKey = provider === 'openai' ? result.openaiApiKey : (result.geminiApiKey || result.apiKey);
      sendResponse({ hasApiKey: !!apiKey, apiKey: apiKey });
    });
    return true;
  }

  if (message.action === 'openSidePanel') {
    chrome.sidePanel.open({ tabId: sender.tab?.id || message.tabId });
    sendResponse({ success: true });
    return true;
  }

  if (message.action === 'getProblemData') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'extractProblem' }, (response) => {
          sendResponse(response);
        });
      }
    });
    return true;
  }

  if (message.action === 'openOptionsPage') {
    chrome.runtime.openOptionsPage();
    sendResponse({ success: true });
    return true;
  }

  if (message.action === 'openSidePanelFromContent') {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      if (tabs[0]) {
        await chrome.sidePanel.open({ tabId: tabs[0].id });
      }
    });
    sendResponse({ success: true });
    return true;
  }
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (tab.url?.includes('leetcode.com/problems/')) {
    await chrome.sidePanel.setOptions({
      tabId,
      path: 'sidepanel.html',
      enabled: true
    });
  }
});

let currentSession = {
  mode: null,
  problemData: null,
  timestamp: null
};

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'setSession') {
    currentSession = {
      mode: message.mode,
      problemData: message.problemData,
      timestamp: Date.now()
    };
    chrome.runtime.sendMessage({
      action: 'sessionUpdated',
      session: currentSession
    }).catch(() => { });
    sendResponse({ success: true });
    return true;
  }

  if (message.action === 'getSession') {
    sendResponse(currentSession);
    return true;
  }
});

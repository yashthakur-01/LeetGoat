document.addEventListener('DOMContentLoaded', async () => {
    const hintBtn = document.getElementById('hintBtn');
    const solutionBtn = document.getElementById('solutionBtn');
    const chatBtn = document.getElementById('chatBtn');
    const settingsBtn = document.getElementById('settingsBtn');
    const setupBtn = document.getElementById('setupBtn');
    const actionButtons = document.getElementById('actionButtons');
    const notOnLeetcode = document.getElementById('notOnLeetcode');
    const noApiKey = document.getElementById('noApiKey');

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const isLeetCodeProblem = tab?.url?.includes('leetcode.com/problems/');

    const result = await chrome.storage.sync.get(['provider', 'geminiApiKey', 'openaiApiKey', 'apiKey']);
    const provider = result.provider || 'gemini';
    const hasApiKey = provider === 'openai' ? !!result.openaiApiKey : !!(result.geminiApiKey || result.apiKey);

    if (!hasApiKey) {
        noApiKey.classList.remove('hidden');
        actionButtons.style.opacity = '0.5';
        actionButtons.style.pointerEvents = 'none';
    }

    if (!isLeetCodeProblem) {
        notOnLeetcode.classList.remove('hidden');
        actionButtons.style.opacity = '0.5';
        actionButtons.style.pointerEvents = 'none';
    }

    settingsBtn.addEventListener('click', () => {
        chrome.runtime.openOptionsPage();
    });

    setupBtn?.addEventListener('click', () => {
        chrome.runtime.openOptionsPage();
    });

    async function ensureContentScript(tabId) {
        try {
            const response = await chrome.tabs.sendMessage(tabId, { action: 'ping' });
            return response?.success === true;
        } catch (error) {
            try {
                await chrome.scripting.executeScript({
                    target: { tabId: tabId },
                    files: ['content.js']
                });
                await new Promise(resolve => setTimeout(resolve, 100));
                return true;
            } catch (injectionError) {
                console.error('Failed to inject content script:', injectionError);
                return false;
            }
        }
    }

    async function handleAction(mode) {
        if (!hasApiKey || !isLeetCodeProblem) return;

        try {
            const isReady = await ensureContentScript(tab.id);
            if (!isReady) {
                console.error('Content script not available');
                return;
            }

            const response = await chrome.tabs.sendMessage(tab.id, { action: 'extractProblem' });

            if (!response || !response.success) {
                console.error('Failed to extract problem data');
                return;
            }

            await chrome.runtime.sendMessage({
                action: 'setSession',
                mode: mode,
                problemData: response.data
            });

            await chrome.sidePanel.open({ tabId: tab.id });
            window.close();
        } catch (error) {
            console.error('Error handling action:', error);
        }
    }

    hintBtn.addEventListener('click', () => handleAction('hint'));
    solutionBtn.addEventListener('click', () => handleAction('solution'));
    chatBtn.addEventListener('click', () => handleAction('chat'));
});

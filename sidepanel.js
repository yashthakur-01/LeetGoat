let currentMode = null;
let currentProblemData = null;
let chatHistory = [];

document.addEventListener('DOMContentLoaded', async () => {
    const savedState = await chrome.storage.local.get(['savedSidepanelState']);

    if (savedState.savedSidepanelState) {
        const restored = savedState.savedSidepanelState;
        currentMode = restored.mode;
        currentProblemData = restored.problemData;
        chatHistory = restored.chatHistory || [];

        document.getElementById('problemTitle').textContent = currentProblemData.title;
        document.getElementById('problemLanguage').textContent = currentProblemData.language;
        updateModeIndicator(currentMode);

        if (restored.contentHtml) {
            document.getElementById('loadingState').classList.add('hidden');
            document.getElementById('contentArea').classList.remove('hidden');
            document.getElementById('responseContent').innerHTML = restored.contentHtml;
        } else if (restored.chatMessagesHtml) {
            document.getElementById('loadingState').classList.add('hidden');
            document.getElementById('chatArea').classList.remove('hidden');
            document.getElementById('chatMessages').innerHTML = restored.chatMessagesHtml;
        }

        await chrome.storage.local.remove(['savedSidepanelState']);
        setupEventListeners();
        return;
    }

    const session = await chrome.runtime.sendMessage({ action: 'getSession' });

    if (!session || !session.mode || !session.problemData) {
        showError('No problem data available. Please click a button from the popup.');
        return;
    }

    currentMode = session.mode;
    currentProblemData = session.problemData;

    document.getElementById('problemTitle').textContent = currentProblemData.title;
    document.getElementById('problemLanguage').textContent = currentProblemData.language;
    updateModeIndicator(currentMode);

    if (currentMode === 'chat') {
        showChatInterface();
    } else {
        generateContent(currentMode);
    }

    setupEventListeners();
});

function setupEventListeners() {
    const closeBtn = document.getElementById('closeBtn');
    const minimizeBtn = document.getElementById('minimizeBtn');
    const sendBtn = document.getElementById('sendBtn');
    const chatInput = document.getElementById('chatInput');
    const retryBtn = document.getElementById('retryBtn');

    closeBtn.addEventListener('click', () => {
        chrome.storage.local.remove(['savedSidepanelState']);
        window.close();
    });

    minimizeBtn.addEventListener('click', async () => {
        const stateToSave = {
            mode: currentMode,
            problemData: currentProblemData,
            chatHistory: chatHistory,
            contentHtml: document.getElementById('responseContent').innerHTML,
            chatMessagesHtml: document.getElementById('chatMessages').innerHTML
        };
        await chrome.storage.local.set({ savedSidepanelState: stateToSave });
        window.close();
    });

    sendBtn.addEventListener('click', sendChatMessage);

    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendChatMessage();
        }
    });

    retryBtn.addEventListener('click', () => {
        if (currentMode === 'chat') {
            showChatInterface();
        } else {
            generateContent(currentMode);
        }
    });

    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.action === 'sessionUpdated' && message.session) {
            const newSession = message.session;
            if (newSession.mode !== currentMode || newSession.problemData?.title !== currentProblemData?.title) {
                currentMode = newSession.mode;
                currentProblemData = newSession.problemData;
                chatHistory = [];

                document.getElementById('problemTitle').textContent = currentProblemData.title;
                document.getElementById('problemLanguage').textContent = currentProblemData.language;
                updateModeIndicator(currentMode);
                document.getElementById('chatMessages').innerHTML = '';

                if (currentMode === 'chat') {
                    showChatInterface();
                } else {
                    generateContent(currentMode);
                }
            }
        }
    });
}

function updateModeIndicator(mode) {
    const modeIcon = document.getElementById('modeIcon');
    const modeText = document.getElementById('modeText');
    const modes = {
        hint: { icon: '💡', text: 'Hint Mode' },
        solution: { icon: '📝', text: 'Solution Mode' },
        chat: { icon: '💬', text: 'Chat Mode' }
    };
    const modeConfig = modes[mode] || modes.hint;
    modeIcon.textContent = modeConfig.icon;
    modeText.textContent = modeConfig.text;
}

function showLoading() {
    document.getElementById('loadingState').classList.remove('hidden');
    document.getElementById('contentArea').classList.add('hidden');
    document.getElementById('chatArea').classList.add('hidden');
    document.getElementById('errorState').classList.add('hidden');
}

function showContent(content) {
    document.getElementById('loadingState').classList.add('hidden');
    document.getElementById('contentArea').classList.remove('hidden');
    document.getElementById('chatArea').classList.add('hidden');
    document.getElementById('errorState').classList.add('hidden');
    document.getElementById('responseContent').innerHTML = formatResponse(content);
}

function showChatInterface() {
    document.getElementById('loadingState').classList.add('hidden');
    document.getElementById('contentArea').classList.add('hidden');
    document.getElementById('chatArea').classList.remove('hidden');
    document.getElementById('errorState').classList.add('hidden');
    if (chatHistory.length === 0) {
        addChatMessage('assistant', `I'm here to help you with "${currentProblemData.title}". Ask me anything about this problem!`);
    }
}

function showError(message) {
    document.getElementById('loadingState').classList.add('hidden');
    document.getElementById('contentArea').classList.add('hidden');
    document.getElementById('chatArea').classList.add('hidden');
    document.getElementById('errorState').classList.remove('hidden');
    document.getElementById('errorMessage').textContent = message;
}

async function generateContent(mode) {
    showLoading();
    try {
        const result = await chrome.storage.sync.get(['provider', 'geminiApiKey', 'geminiModel', 'openaiApiKey', 'openaiModel', 'apiKey', 'model']);
        const provider = result.provider || 'gemini';
        let apiKey, model;

        if (provider === 'openai') {
            apiKey = result.openaiApiKey;
            model = result.openaiModel || 'gpt-4o-mini';
        } else {
            apiKey = result.geminiApiKey || result.apiKey;
            model = result.geminiModel || result.model || 'gemini-2.5-flash-lite';
        }

        if (!apiKey) {
            showError('API key not configured. Please set it in the extension options.');
            return;
        }

        const response = await generateWithAI(provider, apiKey, model, mode, currentProblemData);
        showContent(response);
    } catch (error) {
        console.error('Error generating content:', error);
        showError(error.message || 'Failed to generate content. Please try again.');
    }
}

async function sendChatMessage() {
    const chatInput = document.getElementById('chatInput');
    const message = chatInput.value.trim();
    if (!message) return;

    addChatMessage('user', message, false);
    chatInput.value = '';
    const loadingId = addChatMessage('assistant', '...', true);

    try {
        const result = await chrome.storage.sync.get(['provider', 'geminiApiKey', 'geminiModel', 'openaiApiKey', 'openaiModel', 'apiKey', 'model']);
        const provider = result.provider || 'gemini';
        let apiKey, model;

        if (provider === 'openai') {
            apiKey = result.openaiApiKey;
            model = result.openaiModel || 'gpt-4o-mini';
        } else {
            apiKey = result.geminiApiKey || result.apiKey;
            model = result.geminiModel || result.model || 'gemini-2.5-flash-lite';
        }

        if (!apiKey) {
            removeChatMessage(loadingId);
            addChatMessage('assistant', '❌ API key not configured. Please set it in the extension options.');
            return;
        }

        const response = await generateWithAI(provider, apiKey, model, 'chat', currentProblemData, [...chatHistory, { role: 'user', content: message }]);
        removeChatMessage(loadingId);
        addChatMessage('assistant', response);
        chatHistory.push({ role: 'user', content: message });
        chatHistory.push({ role: 'assistant', content: response });
    } catch (error) {
        console.error('Error in chat:', error);
        removeChatMessage(loadingId);
        addChatMessage('assistant', `❌ Error: ${error.message}`);
    }
}

let messageCounter = 0;

function addChatMessage(role, content, isLoading = false) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageCounter++;
    const messageId = `msg-${Date.now()}-${messageCounter}`;

    messageDiv.id = messageId;
    messageDiv.className = `chat-message ${role}-message ${isLoading ? 'loading' : ''}`;

    if (isLoading) {
        messageDiv.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';
    } else {
        messageDiv.innerHTML = formatResponse(content);
    }

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return messageId;
}

function removeChatMessage(messageId) {
    const message = document.getElementById(messageId);
    if (message) message.remove();
}

function formatResponse(content) {
    let formatted = content
        .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\*([^*]+)\*/g, '<em>$1</em>')
        .replace(/^### (.+)$/gm, '<h4>$1</h4>')
        .replace(/^## (.+)$/gm, '<h3>$1</h3>')
        .replace(/^# (.+)$/gm, '<h2>$1</h2>')
        .replace(/^- (.+)$/gm, '<li>$1</li>')
        .replace(/^(\d+)\. (.+)$/gm, '<li>$2</li>')
        .replace(/\n\n/g, '</p><p>')
        .replace(/\n/g, '<br>');

    formatted = `<p>${formatted}</p>`;
    formatted = formatted.replace(/(<li>.*<\/li>)+/g, '<ul>$&</ul>');
    return formatted;
}

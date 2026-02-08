document.addEventListener('DOMContentLoaded', async () => {
    const providerSelect = document.getElementById('provider');
    const geminiSection = document.getElementById('geminiSection');
    const openaiSection = document.getElementById('openaiSection');
    const geminiApiKeyInput = document.getElementById('geminiApiKey');
    const openaiApiKeyInput = document.getElementById('openaiApiKey');
    const geminiModelSelect = document.getElementById('geminiModel');
    const openaiModelSelect = document.getElementById('openaiModel');
    const saveBtn = document.getElementById('saveBtn');
    const testBtn = document.getElementById('testBtn');
    const settingsForm = document.getElementById('settingsForm');
    const statusMessage = document.getElementById('statusMessage');

    const result = await chrome.storage.sync.get([
        'provider', 'geminiApiKey', 'geminiModel', 'openaiApiKey', 'openaiModel',
        'apiKey', 'model'
    ]);

    if (result.apiKey && !result.geminiApiKey) {
        result.geminiApiKey = result.apiKey;
        result.provider = 'gemini';
    }
    if (result.model && !result.geminiModel) {
        result.geminiModel = result.model;
    }

    if (result.provider) {
        providerSelect.value = result.provider;
        updateProviderSection(result.provider);
    }
    if (result.geminiApiKey) geminiApiKeyInput.value = result.geminiApiKey;
    if (result.geminiModel) geminiModelSelect.value = result.geminiModel;
    if (result.openaiApiKey) openaiApiKeyInput.value = result.openaiApiKey;
    if (result.openaiModel) openaiModelSelect.value = result.openaiModel;

    providerSelect.addEventListener('change', (e) => {
        updateProviderSection(e.target.value);
    });

    function updateProviderSection(provider) {
        if (provider === 'gemini') {
            geminiSection.classList.remove('hidden');
            openaiSection.classList.add('hidden');
        } else {
            geminiSection.classList.add('hidden');
            openaiSection.classList.remove('hidden');
        }
    }

    function showStatus(message, type = 'info') {
        statusMessage.textContent = message;
        statusMessage.className = `status-message ${type}`;
        statusMessage.classList.remove('hidden');
        if (type === 'success') {
            setTimeout(() => statusMessage.classList.add('hidden'), 3000);
        }
    }

    settingsForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const provider = providerSelect.value;
        const geminiApiKey = geminiApiKeyInput.value.trim();
        const geminiModel = geminiModelSelect.value;
        const openaiApiKey = openaiApiKeyInput.value.trim();
        const openaiModel = openaiModelSelect.value;

        if (provider === 'gemini' && !geminiApiKey) {
            showStatus('Please enter your Gemini API key', 'error');
            return;
        }
        if (provider === 'openai' && !openaiApiKey) {
            showStatus('Please enter your OpenAI API key', 'error');
            return;
        }

        saveBtn.disabled = true;
        saveBtn.innerHTML = '<span>Saving...</span>';

        try {
            await chrome.storage.sync.set({
                provider, geminiApiKey, geminiModel, openaiApiKey, openaiModel,
                apiKey: provider === 'gemini' ? geminiApiKey : openaiApiKey,
                model: provider === 'gemini' ? geminiModel : openaiModel
            });
            showStatus('Settings saved successfully!', 'success');
            setTimeout(() => window.close(), 1000);
        } catch (error) {
            showStatus('Failed to save settings: ' + error.message, 'error');
        } finally {
            saveBtn.disabled = false;
            saveBtn.innerHTML = '<span>Save Settings</span>';
        }
    });

    testBtn.addEventListener('click', async () => {
        const provider = providerSelect.value;
        const apiKey = provider === 'gemini' ? geminiApiKeyInput.value.trim() : openaiApiKeyInput.value.trim();
        const model = provider === 'gemini' ? geminiModelSelect.value : openaiModelSelect.value;

        if (!apiKey) {
            showStatus('Please enter an API key first', 'error');
            return;
        }

        testBtn.disabled = true;
        testBtn.innerHTML = '<span>Testing...</span>';
        showStatus('Testing connection...', 'info');

        try {
            let response;
            if (provider === 'gemini') {
                response = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            contents: [{ parts: [{ text: 'Say "Hello! Connection successful." in exactly those words.' }] }]
                        })
                    }
                );
            } else {
                response = await fetch('https://api.openai.com/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${apiKey}`
                    },
                    body: JSON.stringify({
                        model: model,
                        messages: [{ role: 'user', content: 'Say "Hello! Connection successful." in exactly those words.' }],
                        max_tokens: 50
                    })
                });
            }

            if (response.ok) {
                showStatus('✅ Connection successful! API key is valid.', 'success');
            } else {
                const error = await response.json();
                showStatus('❌ API Error: ' + (error.error?.message || 'Invalid API key'), 'error');
            }
        } catch (error) {
            showStatus('❌ Connection failed: ' + error.message, 'error');
        } finally {
            testBtn.disabled = false;
            testBtn.innerHTML = '<span>Test Connection</span>';
        }
    });
});

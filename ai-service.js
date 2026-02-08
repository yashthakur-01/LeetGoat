const PROMPTS = {
    hint: `You are a helpful coding assistant for LeetCode problems. Your task is to provide strategic hints WITHOUT revealing the solution.

**Problem Information:**
- Title: {{title}}
- Language: {{language}}
- Problem Statement: {{problemStatement}}
- Examples: {{examples}}
- Constraints: {{constraints}}

**Instructions:**
1. Identify the key concepts or algorithms relevant to this problem
2. Give 2-3 progressive hints that guide the user toward the solution
3. Start with a broad conceptual hint, then get more specific
4. Do NOT provide the actual solution or complete code
5. Encourage the user to think through the problem

Format your response with clear numbered hints.`,

    solution: `You are an expert coding instructor explaining LeetCode solutions. Provide a complete, well-explained solution.

**Problem Information:**
- Title: {{title}}
- Language: {{language}}
- Problem Statement: {{problemStatement}}
- Examples: {{examples}}
- Constraints: {{constraints}}

**Instructions:**
1. Briefly explain the approach/algorithm
2. Provide the complete solution code in {{language}}
3. Explain the time and space complexity
4. Walk through how the solution works with one example
5. Mention any edge cases handled

Format your response clearly with sections for Approach, Solution Code, Complexity Analysis, and Walkthrough.`,

    chat: `You are a helpful coding tutor assisting with a LeetCode problem. Be conversational and helpful.

**Problem Information:**
- Title: {{title}}
- Language: {{language}}
- Problem Statement: {{problemStatement}}

**Chat History:**
{{chatHistory}}

**Current Question:** {{question}}

**Instructions:**
1. Answer the user's question directly and helpfully
2. If they're stuck, provide guidance without immediately giving the full answer
3. Use code examples when helpful
4. Be encouraging and supportive`
};

function buildPrompt(mode, problemData, chatHistory = []) {
    let promptTemplate = PROMPTS[mode] || PROMPTS.hint;
    let formattedChatHistory = '';
    if (mode === 'chat' && chatHistory.length > 0) {
        formattedChatHistory = chatHistory
            .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
            .join('\n');
    }
    return promptTemplate
        .replace('{{title}}', problemData.title || 'Unknown')
        .replace('{{language}}', problemData.language || 'Unknown')
        .replace(/\{\{language\}\}/g, problemData.language || 'Unknown')
        .replace('{{problemStatement}}', problemData.problemStatement || 'No description available')
        .replace('{{examples}}', problemData.examples?.join('\n\n') || 'No examples')
        .replace('{{constraints}}', problemData.constraints || 'No constraints specified')
        .replace('{{chatHistory}}', formattedChatHistory)
        .replace('{{question}}', chatHistory[chatHistory.length - 1]?.content || '');
}

async function callGeminiAPI(apiKey, model, prompt) {
    const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 4096,
                },
                safetySettings: [
                    { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
                    { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
                    { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
                    { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" }
                ]
            })
        }
    );
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Gemini API error');
    }
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
        throw new Error('No response generated from Gemini. Please try again.');
    }
    return text;
}

async function callOpenAIAPI(apiKey, model, prompt) {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: model,
            messages: [
                { role: 'system', content: 'You are an expert coding assistant helping with LeetCode problems. Format your responses with clear structure using markdown.' },
                { role: 'user', content: prompt }
            ],
            temperature: 0.7,
            max_tokens: 4096
        })
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'OpenAI API error');
    }
    const data = await response.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text) {
        throw new Error('No response generated from OpenAI. Please try again.');
    }
    return text;
}

async function generateWithAI(provider, apiKey, model, mode, problemData, chatHistory = []) {
    const prompt = buildPrompt(mode, problemData, chatHistory);
    if (provider === 'openai') {
        return await callOpenAIAPI(apiKey, model, prompt);
    } else {
        return await callGeminiAPI(apiKey, model, prompt);
    }
}

if (typeof window !== 'undefined') {
    window.generateWithAI = generateWithAI;
}

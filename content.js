const SELECTORS = {
    title: 'a[href^="/problems/"].no-underline',
    problemStatement: 'div[data-track-load="description_content"]',
    languageButton: 'button.rounded.items-center.whitespace-nowrap',
    languageButtonAlt: '[data-state] button:has(div.relative)',
    codeEditor: '.monaco-editor .view-lines'
};

function extractProblemData() {
    try {
        const titleElement = document.querySelector(SELECTORS.title);
        const title = titleElement?.textContent?.trim() || 'Unknown Problem';

        const statementElement = document.querySelector(SELECTORS.problemStatement);
        let problemStatement = '';

        if (statementElement) {
            problemStatement = statementElement.innerHTML;
            const textContent = statementElement.innerText || statementElement.textContent;
            problemStatement = textContent.trim();
        }

        let language = 'Unknown';
        const knownLanguages = ['JavaScript', 'TypeScript', 'Python3', 'Python', 'C++', 'C#', 'Java', 'PHP', 'Swift', 'Kotlin', 'Dart', 'Go', 'Ruby', 'Scala', 'Rust', 'Racket', 'Erlang', 'Elixir', 'C'];

        const allButtons = document.querySelectorAll('button');
        for (const btn of allButtons) {
            const directText = Array.from(btn.childNodes)
                .filter(node => node.nodeType === Node.TEXT_NODE)
                .map(node => node.textContent.trim())
                .join('');

            const fullText = btn.textContent?.trim() || '';

            for (const lang of knownLanguages) {
                if (directText === lang) {
                    language = lang;
                    break;
                }
                if (directText.startsWith(lang + ' ') || directText === lang) {
                    language = lang;
                    break;
                }
                if (fullText === lang && btn.classList.contains('rounded')) {
                    language = lang;
                    break;
                }
            }
            if (language !== 'Unknown') break;
        }

        if (language === 'Unknown') {
            const editorLangHint = document.querySelector('[data-mode-id]');
            if (editorLangHint) {
                const modeId = editorLangHint.getAttribute('data-mode-id');
                const modeMap = {
                    'cpp': 'C++', 'c': 'C', 'java': 'Java', 'python': 'Python',
                    'javascript': 'JavaScript', 'typescript': 'TypeScript'
                };
                language = modeMap[modeId] || modeId;
            }
        }

        let currentCode = '';
        const editorLines = document.querySelectorAll('.monaco-editor .view-line');
        if (editorLines.length > 0) {
            currentCode = Array.from(editorLines).map(line => line.textContent).join('\n');
        }

        const examples = [];
        const exampleMatches = problemStatement.match(/Example \d+:[\s\S]*?(?=Example \d+:|Constraints:|$)/g);
        if (exampleMatches) {
            examples.push(...exampleMatches.map(ex => ex.trim()));
        }

        let constraints = '';
        const constraintMatch = problemStatement.match(/Constraints:[\s\S]*$/);
        if (constraintMatch) {
            constraints = constraintMatch[0].trim();
        }

        return { title, problemStatement, language, currentCode, examples, constraints, url: window.location.href };
    } catch (error) {
        console.error('Error extracting problem data:', error);
        return null;
    }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'extractProblem') {
        const data = extractProblemData();
        sendResponse({ success: !!data, data });
        return true;
    }
    if (message.action === 'ping') {
        sendResponse({ success: true });
        return true;
    }
});

const FLOATING_BUTTON_ID = 'leetcode-assistant-floating-btn';

function createFloatingButton() {
    removeFloatingButton();
    const button = document.createElement('div');
    button.id = FLOATING_BUTTON_ID;
    const goatIconUrl = chrome.runtime.getURL('icons/goat-svgrepo-com.svg');

    button.innerHTML = `
        <div style="
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 56px;
            height: 56px;
            background: linear-gradient(135deg, #00d4ff 0%, #7c3aed 100%);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            box-shadow: 0 4px 20px rgba(0, 212, 255, 0.4);
            z-index: 99999;
            transition: all 0.2s ease;
            padding: 6px;
        " onmouseover="this.style.transform='scale(1.1)'; this.style.boxShadow='0 6px 25px rgba(0, 212, 255, 0.5)';"
           onmouseout="this.style.transform='scale(1)'; this.style.boxShadow='0 4px 20px rgba(0, 212, 255, 0.4)';">
            <img src="${goatIconUrl}" alt="LeetGoat" style="width: 40px; height: 40px;">
        </div>
        <div style="
            position: fixed;
            bottom: 80px;
            right: 20px;
            background: #1e2746;
            color: white;
            padding: 8px 12px;
            border-radius: 8px;
            font-size: 12px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
            z-index: 99998;
            opacity: 0;
            transition: opacity 0.2s ease;
            pointer-events: none;
        " id="leetcode-assistant-tooltip">
            Restore Sidebar
        </div>
    `;

    const mainBtn = button.querySelector('div');
    const tooltip = button.querySelector('#leetcode-assistant-tooltip');

    mainBtn.addEventListener('mouseenter', () => tooltip.style.opacity = '1');
    mainBtn.addEventListener('mouseleave', () => tooltip.style.opacity = '0');

    mainBtn.addEventListener('click', async () => {
        try {
            await chrome.runtime.sendMessage({ action: 'openSidePanelFromContent' });
        } catch (error) {
            console.error('Error opening sidebar:', error);
        }
    });

    document.body.appendChild(button);
}

function removeFloatingButton() {
    const existing = document.getElementById(FLOATING_BUTTON_ID);
    if (existing) existing.remove();
}

async function checkAndShowFloatingButton() {
    try {
        const savedState = await chrome.storage.local.get(['savedSidepanelState']);
        if (savedState.savedSidepanelState) {
            createFloatingButton();
        } else {
            removeFloatingButton();
        }
    } catch (error) {
        console.error('Error checking saved state:', error);
    }
}

chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes.savedSidepanelState) {
        if (changes.savedSidepanelState.newValue) {
            createFloatingButton();
        } else {
            removeFloatingButton();
        }
    }
});

checkAndShowFloatingButton();

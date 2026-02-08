# 🐐 LeetGoat

AI-powered Chrome extension to help you solve LeetCode problems with hints, solutions, and interactive chat.

![LeetGoat](icons/goat-svgrepo-com.svg)

## Features

- 💡 **Smart Hints** - Get progressive hints without spoiling the solution
- 📝 **Complete Solutions** - Full solutions with explanations and complexity analysis
- 💬 **Interactive Chat** - Ask follow-up questions about the problem
- 🔄 **Minimize & Restore** - Save your session and restore it later via floating button
- 🌐 **Multi-Provider** - Supports both Google Gemini and OpenAI

## Installation

1. Clone or download this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable **Developer mode** (top right)
4. Click **Load unpacked** and select the `ext` folder
5. Click the LeetGoat icon and configure your API key

## Configuration

1. Click the ⚙️ settings icon in the extension popup
2. Select your AI provider (Gemini or OpenAI)
3. Enter your API key:
   - **Gemini**: Get free key at [AI Studio](https://aistudio.google.com/app/apikey)
   - **OpenAI**: Get key at [OpenAI Platform](https://platform.openai.com/api-keys)
4. Choose your preferred model
5. Click **Save Settings**

## Usage

1. Navigate to any LeetCode problem page
2. Click the LeetGoat extension icon
3. Choose an action:
   - **💡 Give Hint** - Strategic hints to guide your thinking
   - **📝 Full Solution** - Complete solution with explanation
   - **💬 Chat** - Ask questions about the problem

### Minimize & Restore

- Click **➖** to minimize the sidebar (content is preserved)
- A floating 🐐 button appears on the LeetCode page
- Click the floating button to restore your session

## Supported Languages

C++, Java, Python, Python3, JavaScript, TypeScript, C, C#, PHP, Swift, Kotlin, Dart, Go, Ruby, Scala, Rust, Racket, Erlang, Elixir

## AI Models

### Google Gemini (Free)
- Gemini 2.5 Flash Lite (Fast)
- Gemini 2.5 Flash (Balanced)
- Gemini 2.5 Pro (Advanced)

### OpenAI
- GPT-4o Mini (Fast & Affordable)
- GPT-4o (Advanced)
- GPT-4 Turbo (Legacy)

## Project Structure

```
ext/
├── manifest.json      # Extension configuration
├── popup.html/js      # Extension popup UI
├── sidepanel.html/js  # Sidebar panel UI
├── options.html/js    # Settings page
├── content.js         # LeetCode page integration
├── background.js      # Service worker
├── ai-service.js      # AI API integration
├── styles.css         # Shared styles
└── icons/             # Extension icons
```

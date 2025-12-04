# Frontend Component - Component Context (Tier 2)

> **Note**: This is component-specific context. See root **CLAUDE.md** for master project context and coding standards.

## Purpose
The frontend component provides a minimal, efficient single-page application for GitLab PMs to interact with Claude Code agents. It offers a clean interface for entering prompts and viewing real-time agent responses in a terminal-style display.

## Current Status: Planning 📋
UI design defined, awaiting implementation of HTML structure, styling, and JavaScript client logic.

## Component-Specific Development Guidelines
- **Framework**: Vanilla JavaScript (no framework for simplicity)
- **Architecture Pattern**: Event-driven with minimal state management
- **Code Organization**: Separation of concerns (HTML structure, CSS styling, JS behavior)
- **Integration Patterns**: EventSource API for SSE, Fetch API for initial requests
- **Quality Standards**: Semantic HTML, accessible UI, responsive design

## Key Component Structure

### Core Modules (`src/frontend/`)
- **index.html** - Single-page application structure
  - Semantic HTML5 markup
  - Accessibility attributes (ARIA labels, roles)
  - Minimal inline styles for critical rendering
- **css/** - Styling and layout
  - **styles.css** - Main stylesheet with CSS variables
  - Responsive grid layout
  - Terminal-style viewer styling
- **js/** - JavaScript functionality
  - **main.js** - Application entry point and initialization
  - **client/** - Client-side communication logic
    - **sseClient.js** - EventSource management and reconnection
    - **messageRenderer.js** - Message formatting and display
  - **utils/** - Helper functions
    - **domHelpers.js** - DOM manipulation utilities
    - **formatters.js** - JSON formatting and timestamp display

## Implementation Highlights

### UI Layout Structure
- **Header Section**: Application title and status indicator
- **Input Section**: System and User prompt textareas
- **Control Section**: Run/Stop buttons with state management
- **Output Section**: Terminal-style message viewer with auto-scroll

### State Management Pattern
- **Minimal State**: Only track connection status and run state
- **DOM as State**: Use data attributes for component state
- **Event-Driven Updates**: React to SSE messages and user actions
- **No External State Library**: Keep it simple for maintainability

### EventSource Integration
- **Connection Management**: Automatic reconnection with backoff
- **Message Handling**: Parse and render JSON messages
- **Error Recovery**: Display connection errors to user
- **Cleanup**: Proper connection closure on stop/unload

## Critical Implementation Details

### HTML Structure Pattern
**Semantic and Accessible Markup**:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Duo Agent Sandbox</title>
  <link rel="stylesheet" href="css/styles.css">
</head>
<body>
  <main class="app-container">
    <header class="app-header">
      <h1>Claude Code Agent Runner</h1>
      <div class="status-indicator" data-status="idle">
        <span class="status-text">Ready</span>
      </div>
    </header>
    
    <section class="prompts-section">
      <div class="prompt-group">
        <label for="system-prompt">System Prompt</label>
        <textarea id="system-prompt" placeholder="Enter system instructions..."></textarea>
      </div>
      <div class="prompt-group">
        <label for="user-prompt">User Prompt</label>
        <textarea id="user-prompt" placeholder="Enter your request..."></textarea>
      </div>
    </section>
    
    <section class="controls-section">
      <button id="run-btn" class="btn btn-primary">Run</button>
      <button id="stop-btn" class="btn btn-secondary" disabled>Stop</button>
      <button id="copy-btn" class="btn btn-tertiary">Copy Output</button>
    </section>
    
    <section class="output-section">
      <div id="terminal-view" class="terminal" role="log" aria-live="polite">
        <!-- Messages will be appended here -->
      </div>
    </section>
  </main>
  
  <script type="module" src="js/main.js"></script>
</body>
</html>
```

### EventSource Connection Pattern
**Robust SSE Client Implementation**:

```javascript
// sseClient.js
class SSEClient {
  constructor(url, options = {}) {
    this.url = url;
    this.reconnectDelay = 1000;
    this.maxReconnectDelay = 30000;
    this.reconnectAttempts = 0;
  }
  
  connect(systemPrompt, userPrompt) {
    // POST request to establish SSE connection
    const eventSource = new EventSource(this.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemPrompt, userPrompt })
    });
    
    eventSource.onmessage = this.handleMessage.bind(this);
    eventSource.onerror = this.handleError.bind(this);
    
    return eventSource;
  }
  
  handleMessage(event) {
    const data = JSON.parse(event.data);
    this.onMessage?.(data);
  }
  
  handleError(error) {
    this.reconnect();
  }
  
  reconnect() {
    setTimeout(() => {
      this.reconnectDelay = Math.min(
        this.reconnectDelay * 2,
        this.maxReconnectDelay
      );
      this.connect();
    }, this.reconnectDelay);
  }
}
```

### Message Rendering Pattern
**Terminal-Style Display**:

```javascript
// messageRenderer.js
class MessageRenderer {
  constructor(container) {
    this.container = container;
  }
  
  renderMessage(message) {
    const messageEl = document.createElement('div');
    messageEl.className = `message message-${message.type}`;
    
    const timestamp = new Date().toLocaleTimeString();
    messageEl.innerHTML = `
      <span class="timestamp">[${timestamp}]</span>
      <span class="type">${message.type}:</span>
      <pre class="content">${this.formatJSON(message.data)}</pre>
    `;
    
    this.container.appendChild(messageEl);
    this.scrollToBottom();
  }
  
  formatJSON(data) {
    return JSON.stringify(data, null, 2);
  }
  
  scrollToBottom() {
    this.container.scrollTop = this.container.scrollHeight;
  }
}
```

## Development Notes

### Browser Compatibility
- Target modern browsers (Chrome, Firefox, Safari, Edge latest)
- Use native APIs (EventSource, Fetch, ES6+)
- No polyfills needed for development environment

### Accessibility Requirements
- Keyboard navigation for all controls
- ARIA labels for screen readers
- Focus management during state changes
- Status announcements for screen readers

### Performance Considerations
- Lazy render messages (virtual scrolling for large outputs)
- Debounce resize events
- Efficient DOM updates (batch operations)
- Memory cleanup for long sessions

### Styling Approach
- CSS custom properties for theming
- Mobile-responsive with CSS Grid/Flexbox
- Terminal aesthetic with monospace fonts
- Smooth animations for state transitions

---

*This component documentation provides context for AI-assisted development within the frontend. For system-wide patterns and standards, reference the master CLAUDE.md file.*
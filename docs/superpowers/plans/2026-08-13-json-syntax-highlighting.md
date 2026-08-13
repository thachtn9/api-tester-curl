# JSON Syntax Highlighting Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add syntax color formatting (Highlighting) for JSON responses in the ResponseViewer component.

**Architecture:** Create a `jsonHighlighter.js` utility that safely converts a formatted JSON string into HTML with CSS token spans for keys, strings, numbers, booleans, null, and punctuation, styled via CSS rules in `src/index.css` and integrated into `ResponseViewer.jsx`.

**Tech Stack:** React, Vanilla CSS, JS Regex formatting.

## Global Constraints

- Do not introduce external dependencies.
- Ensure XSS safety by escaping HTML entities (`&`, `<`, `>`) before inserting HTML spans.
- Maintain dark-mode design system consistency.

---

### Task 1: Create JSON Syntax Highlighter Utility

**Files:**
- Create: `src/utils/jsonHighlighter.js`

**Interfaces:**
- Produces: `highlightJson(jsonInput: string | object): string`

- [ ] **Step 1: Create `src/utils/jsonHighlighter.js`**

```javascript
/**
 * Safely converts a JSON string or object into HTML string with syntax highlighting spans.
 * Escapes HTML characters to prevent XSS.
 * 
 * @param {string|object} input 
 * @returns {string} HTML string with syntax highlighted spans
 */
export function highlightJson(input) {
  if (input === undefined || input === null) return '';
  
  let jsonString = '';
  if (typeof input === 'object') {
    try {
      jsonString = JSON.stringify(input, null, 2);
    } catch {
      jsonString = String(input);
    }
  } else if (typeof input === 'string') {
    try {
      // Format minified JSON string into pretty JSON string if valid
      const parsed = JSON.parse(input);
      jsonString = JSON.stringify(parsed, null, 2);
    } catch {
      jsonString = input;
    }
  } else {
    jsonString = String(input);
  }

  // 1. Escape HTML special characters
  const escaped = jsonString
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // 2. Syntax Highlight via Regex
  const jsonRegex = /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?|[{}\[\]:,])/g;

  return escaped.replace(jsonRegex, (match) => {
    let cls = 'json-punctuation';

    if (/^"/.test(match)) {
      if (/:$/.test(match)) {
        // Property key
        cls = 'json-key';
        const keyText = match.slice(0, -1);
        return `<span class="${cls}">${keyText}</span>:`;
      } else {
        // String value
        cls = 'json-string';
      }
    } else if (/true|false/.test(match)) {
      cls = 'json-boolean';
    } else if (/null/.test(match)) {
      cls = 'json-null';
    } else if (!isNaN(Number(match))) {
      cls = 'json-number';
    }

    return `<span class="${cls}">${match}</span>`;
  });
}
```

- [ ] **Step 2: Commit utility**

```bash
git add src/utils/jsonHighlighter.js
git commit -m "feat: add highlightJson syntax highlighter utility"
```

---

### Task 2: Add CSS Rules for JSON Syntax Highlighting

**Files:**
- Modify: `src/index.css`

- [ ] **Step 1: Add syntax highlighting classes to `src/index.css`**

Add the following at the end of `src/index.css`:

```css
/* JSON Syntax Highlighting Colors */
.json-key {
  color: var(--accent-cyan);
  font-weight: 500;
}

.json-string {
  color: var(--status-2xx);
}

.json-number {
  color: var(--status-3xx);
}

.json-boolean,
.json-null {
  color: #A855F7;
  font-weight: 500;
}

.json-punctuation {
  color: var(--text-secondary);
}
```

- [ ] **Step 2: Commit CSS changes**

```bash
git add src/index.css
git commit -m "style: add JSON syntax highlighting CSS tokens"
```

---

### Task 3: Update `ResponseViewer.jsx` to Render Highlighted JSON

**Files:**
- Modify: `src/components/ResponseViewer.jsx`

- [ ] **Step 1: Import `highlightJson` in `src/components/ResponseViewer.jsx`**

Add import statement:
```javascript
import { highlightJson } from '../utils/jsonHighlighter';
```

- [ ] **Step 2: Update "Pretty JSON" tab rendering**

Replace:
```jsx
{/* Tab 1: Pretty JSON */}
{activeTab === 'json' && (
  <pre 
    style={{ 
      margin: 0, 
      fontFamily: "'Fira Code', monospace", 
      fontSize: '0.85rem', 
      lineHeight: '1.5', 
      color: 'var(--text-primary)',
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word'
    }}
  >
    <code>{getFormattedBody()}</code>
  </pre>
)}
```

With:
```jsx
{/* Tab 1: Pretty JSON */}
{activeTab === 'json' && (
  <pre 
    style={{ 
      margin: 0, 
      fontFamily: "'Fira Code', monospace", 
      fontSize: '0.85rem', 
      lineHeight: '1.5', 
      color: 'var(--text-primary)',
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word'
    }}
  >
    <code dangerouslySetInnerHTML={{ __html: highlightJson(response?.data) }} />
  </pre>
)}
```

- [ ] **Step 3: Test build / dev server verification**

Run `npm run build` or `npm test` to verify no compilation/linting errors exist.

- [ ] **Step 4: Commit `ResponseViewer.jsx` updates**

```bash
git add src/components/ResponseViewer.jsx
git commit -m "feat: integrate JSON syntax highlighting in ResponseViewer"
```

# JSON Body Syntax Highlighting Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement realtime syntax color highlighting in the JSON Body Editor component (`BodyEditor.jsx`).

**Architecture:** Integrate `highlightJson` from `src/utils/jsonHighlighter.js` into a dual-layer editor container in `BodyEditor.jsx` with synchronized scrolling and transparent caret styling.

**Tech Stack:** React, Vanilla CSS, JS Regex.

## Global Constraints
- Do not affect native textarea input, paste, or selection handling.
- Synchronize scroll position between backdrop `<pre>` and foreground `<textarea>`.
- Maintain clean build with zero errors.

---

### Task 1: Update `BodyEditor.jsx` with Layered Syntax Highlighting

**Files:**
- Modify: `src/components/BodyEditor.jsx`

- [ ] **Step 1: Import `highlightJson` and add scroll ref in `src/components/BodyEditor.jsx`**

Import `highlightJson` from `../utils/jsonHighlighter`.
Add `textareaRef` and `backdropRef` with `handleScroll` callback:

```javascript
import { useState, useMemo, useRef } from 'react';
import { highlightJson } from '../utils/jsonHighlighter';

// Inside BodyEditor component:
const textareaRef = useRef(null);
const backdropRef = useRef(null);

const handleScroll = () => {
  if (textareaRef.current && backdropRef.current) {
    backdropRef.current.scrollTop = textareaRef.current.scrollTop;
    backdropRef.current.scrollLeft = textareaRef.current.scrollLeft;
  }
};
```

- [ ] **Step 2: Update Editor Body Area in `BodyEditor.jsx`**

Replace the simple `<textarea>` container with:

```jsx
<div style={{ position: 'relative', width: '100%', minHeight: '220px' }}>
  {/* Highlighted Syntax Backdrop */}
  {bodyType === 'json' && body.trim() && jsonValidation.isValid && (
    <pre
      ref={backdropRef}
      aria-hidden="true"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        margin: 0,
        padding: '0.5rem 0.75rem',
        fontFamily: "'Fira Code', monospace",
        fontSize: '0.85rem',
        lineHeight: '1.45',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        overflow: 'hidden',
        pointerEvents: 'none',
        borderRadius: 'var(--radius-md)',
        border: '1px solid transparent',
        boxSizing: 'border-box'
      }}
    >
      <code dangerouslySetInnerHTML={{ __html: highlightJson(body) }} />
    </pre>
  )}

  {/* Interactive Textarea Foreground */}
  <textarea
    ref={textareaRef}
    className="input input-mono"
    rows={10}
    value={body}
    onChange={(e) => onChange && onChange(e.target.value)}
    onBlur={handleBlur}
    onScroll={handleScroll}
    placeholder={
      bodyType === 'json' 
        ? '{\n  "name": "Jane Doe",\n  "email": "jane@example.com"\n}'
        : 'Raw text content...'
    }
    style={{
      width: '100%',
      height: '100%',
      minHeight: '220px',
      lineHeight: '1.45',
      fontSize: '0.85rem',
      fontFamily: "'Fira Code', monospace",
      resize: 'vertical',
      backgroundColor: (bodyType === 'json' && body.trim() && jsonValidation.isValid) ? 'transparent' : 'var(--bg-primary)',
      color: (bodyType === 'json' && body.trim() && jsonValidation.isValid) ? 'transparent' : 'var(--text-primary)',
      caretColor: 'var(--text-primary)',
      borderColor: (bodyType === 'json' && body.trim() && !jsonValidation.isValid) ? 'var(--status-4xx)' : undefined,
      position: 'relative',
      zIndex: 1
    }}
  />
</div>
```

- [ ] **Step 3: Test build**

Run `npm run build` to confirm 0 compilation errors.

- [ ] **Step 4: Commit `BodyEditor.jsx` updates**

```bash
git add src/components/BodyEditor.jsx
git commit -m "feat: add syntax highlighting to JSON body editor"
```

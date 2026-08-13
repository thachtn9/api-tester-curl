# Design Spec: JSON Body Editor Syntax Highlighting

## Goal
Add realtime syntax color highlighting to the JSON Body Editor component (`BodyEditor.jsx`), displaying property keys, strings, numbers, booleans, nulls, and punctuation in distinct dark-theme token colors while retaining native textarea input, cursor, and selection behavior.

## Architecture & Design

### 1. Highlighting Utility Reuse (`src/utils/jsonHighlighter.js`)
- Reuse existing `highlightJson(input)` function to parse raw or formatted JSON into syntax-highlighted HTML spans (`.json-key`, `.json-string`, `.json-number`, `.json-boolean`, `.json-null`, `.json-punctuation`).

### 2. Layered Syntax Highlight Editor (`src/components/BodyEditor.jsx`)
- Construct a dual-layered container inside `BodyEditor.jsx`:
  - **Highlighted Backdrop Layer (`<pre><code>`)**:
    - Positioned absolutely behind the textarea.
    - Set `pointerEvents: 'none'`.
    - Renders `dangerouslySetInnerHTML={{ __html: highlightJson(body) }}` when `bodyType === 'json'` and `jsonValidation.isValid`.
    - Shares exact typography CSS: `fontFamily: "'Fira Code', monospace"`, `fontSize`, `lineHeight`, `padding`, `letterSpacing`, `wordBreak: 'break-word'`, `whiteSpace: 'pre-wrap'`.
  - **Interactive Textarea Foreground Layer (`<textarea>`)**:
    - Set `color: 'transparent'` when highlighted backdrop is active, while keeping `caretColor: 'var(--text-primary)'` (or `#ffffff`) so the text cursor remains visible.
    - Captures input, paste, selection, and scroll events natively.
    - Synchronizes scroll position (`scrollTop`, `scrollLeft`) with the background `<pre>` element.

### 3. Visual Tokens (`src/index.css`)
- Keys: `#06B6D4` (Cyan)
- Strings: `#10B981` (Green)
- Numbers: `#F59E0B` (Amber)
- Booleans/Null: `#A855F7` (Purple)
- Punctuation: `#9CA3AF` (Secondary Text)

## Verification & Testing
- Type and paste JSON inside the body editor and verify keys, strings, numbers, booleans, and punctuation show proper syntax colors.
- Verify text cursor, selection highlighting, and scroll sync behave cleanly without jitter.
- Confirm `npm run build` succeeds with zero errors.

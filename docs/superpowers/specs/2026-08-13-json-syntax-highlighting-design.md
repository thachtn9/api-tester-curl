# Design Spec: JSON Syntax Highlighting for Response Viewer

## Goal
Enhance the API tester application by adding color syntax highlighting to the JSON response panel in `ResponseViewer.jsx`.

## Architecture & Design

### 1. Highlighting Utility (`src/utils/jsonHighlighter.js`)
Create a dedicated utility module to format JSON strings into XSS-safe HTML markup with syntax highlighting classes:
- Escape raw HTML characters (`&`, `<`, `>`).
- Use regular expressions to detect JSON tokens:
  - **Keys**: Quoted strings followed by a colon (`"key":`) -> class `.json-key`
  - **Strings**: Quoted string values -> class `.json-string`
  - **Numbers**: Integer or floating-point values -> class `.json-number`
  - **Booleans & Null**: `true`, `false`, `null` -> class `.json-boolean` / `.json-null`
  - **Punctuation**: Brackets, braces, commas -> class `.json-punctuation`

### 2. Styling Tokens (`src/index.css`)
Define CSS classes matching the existing dark theme palette:
- `.json-key`: `#06B6D4` (Cyan)
- `.json-string`: `#10B981` (Emerald Green)
- `.json-number`: `#F59E0B` (Amber)
- `.json-boolean`, `.json-null`: `#8B5CF6` (Purple)
- `.json-punctuation`: `#9CA3AF` (Secondary Text)

### 3. Component Updates (`src/components/ResponseViewer.jsx`)
- Import `highlightJson` helper.
- Pass formatted JSON string through `highlightJson()` in the Pretty JSON tab.
- Render rendered HTML string securely via `dangerouslySetInnerHTML`.

## Testing & Verification
- Test formatting with primitive JSON types (Strings, Numbers, Booleans, Null).
- Test nested objects and array responses.
- Verify fallback handling when response is raw text / non-JSON.

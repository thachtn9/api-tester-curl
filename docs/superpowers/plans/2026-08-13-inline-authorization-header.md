# Inline Authorization Header Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Streamline authorization into the Headers tab inline with the `Authorization` header row, remove the separate Auth tab, auto-prepend `Bearer ` if missing, and fallback to collection token when empty.

**Architecture:** Update `KeyValueEditor.jsx` to display collection key placeholders and key icons on `Authorization` header rows, remove `AuthEditor.jsx`, and update `App.jsx` header processing logic.

**Tech Stack:** React, Vanilla CSS.

## Global Constraints
- Automatically format `Authorization` header value with `Bearer ` prefix if user types raw token string.
- Never duplicate `Bearer Bearer`.
- Maintain clean 3-tab layout (Params, Headers, Body).

---

### Task 1: Update `KeyValueEditor.jsx` & Delete `AuthEditor.jsx`

**Files:**
- Delete: `src/components/AuthEditor.jsx`
- Modify: `src/components/KeyValueEditor.jsx`

- [ ] **Step 1: Delete `src/components/AuthEditor.jsx`**

```bash
rm src/components/AuthEditor.jsx
```

- [ ] **Step 2: Update `src/components/KeyValueEditor.jsx`**

Add `Key` icon import from `lucide-react`.
Accept `collectionToken` prop in `KeyValueEditor`:

```jsx
import { Plus, Trash2, Key } from 'lucide-react';

export default function KeyValueEditor({
  items = [],
  onChange,
  title,
  placeholderKey = 'Key',
  placeholderValue = 'Value',
  addButtonText = '+ Add Row',
  collectionToken = ''
}) {
```

For each row:
Check if `isAuthHeader = item.key && item.key.trim().toLowerCase() === 'authorization'`.
If `isAuthHeader`:
- Compute `computedPlaceholder`:
  `item.value ? placeholderValue : (collectionToken ? `Bearer ${collectionToken.substring(0, 18)}... (Collection Key)` : 'Bearer <token>')`
- Render `computedPlaceholder` in Value input `placeholder`.
- Render a small `🔑` icon badge inside row if `collectionToken && !item.value`.

- [ ] **Step 3: Commit KeyValueEditor updates**

```bash
git rm src/components/AuthEditor.jsx
git add src/components/KeyValueEditor.jsx
git commit -m "feat: add inline collection key placeholder in KeyValueEditor and remove AuthEditor"
```

---

### Task 2: Update `App.jsx` Header Processing & Tab Bar

**Files:**
- Modify: `src/App.jsx`

- [ ] **Step 1: Remove Auth tab button & AuthEditor import in `src/App.jsx`**

Remove `import AuthEditor from './components/AuthEditor';`
Remove `'auth'` tab button in middle panel details tabs.
Ensure `activeTab` only toggles between `'params' | 'headers' | 'body'`.

- [ ] **Step 2: Update `handleSendRequest()` in `src/App.jsx`**

Update `activeHeaders` processing:

```javascript
const activeDomain = extractDomainFromUrl(url);
const domainToken = getCollectionToken(activeDomain);

let activeHeaders = headers.filter(h => h && h.enabled !== false && h.key && h.key.trim() !== '');

const authIndex = activeHeaders.findIndex(h => h.key.trim().toLowerCase() === 'authorization');

if (authIndex >= 0) {
  const userVal = (activeHeaders[authIndex].value || '').trim();
  if (userVal) {
    const formatted = userVal.startsWith('Bearer ') ? userVal : `Bearer ${userVal}`;
    activeHeaders[authIndex] = { ...activeHeaders[authIndex], value: formatted };
  } else if (domainToken) {
    const formatted = domainToken.startsWith('Bearer ') ? domainToken : `Bearer ${domainToken}`;
    activeHeaders[authIndex] = { ...activeHeaders[authIndex], value: formatted };
  }
} else if (domainToken) {
  const formatted = domainToken.startsWith('Bearer ') ? domainToken : `Bearer ${domainToken}`;
  activeHeaders.push({ key: 'Authorization', value: formatted, enabled: true });
}
```

- [ ] **Step 3: Pass `collectionToken` to `<KeyValueEditor>` for Headers**

In `App.jsx` where `activeTab === 'headers'`:
```jsx
{activeTab === 'headers' && (
  <KeyValueEditor
    items={headers}
    onChange={setHeaders}
    title="HTTP Headers"
    placeholderKey="Header"
    placeholderValue="Value"
    addButtonText="+ Add Header"
    collectionToken={getCollectionToken(extractDomainFromUrl(url))}
  />
)}
```

- [ ] **Step 4: Test build and verify clean behavior**

Run `npm run build` to confirm 0 compilation errors.

- [ ] **Step 5: Commit `App.jsx` updates**

```bash
git add src/App.jsx
git commit -m "feat: simplify to 3-tab layout and streamline inline Authorization header formatting"
```

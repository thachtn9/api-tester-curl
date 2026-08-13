# Collection JWT Token Auto-Extraction & Authorization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement automatic JWT token extraction from API responses, per-collection token storage, automatic `Authorization: Bearer <token>` header injection, Auth Tab configuration, response header token button, and Sidebar token indicators.

**Architecture:** Add `tokenExtractor.js` utility, extend `storageService.js` with collection token persistence, create `AuthEditor.jsx` component, update `ResponseViewer.jsx` with token badge button, update `Sidebar.jsx` with token status indicator, and integrate authorization header flow in `App.jsx`.

**Tech Stack:** React, Vanilla CSS, JS Regex.

## Global Constraints
- Do not introduce external dependencies.
- Automatically format Authorization header with `Bearer ` prefix.
- Preserve all existing request state when switching auth modes.

---

### Task 1: Create Token Extractor Utility

**Files:**
- Create: `src/utils/tokenExtractor.js`

**Interfaces:**
- Produces: `extractJwtToken(responseData: any): string | null`

- [ ] **Step 1: Create `src/utils/tokenExtractor.js`**

```javascript
/**
 * Recursively scans object or string for JWT tokens.
 * A JWT token matches three base64url strings separated by dots starting with 'eyJ'.
 * 
 * @param {any} data 
 * @returns {string|null} Extracted JWT token string or null
 */
export function extractJwtToken(data) {
  if (data === undefined || data === null) return null;

  const jwtRegex = /\beyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\b/;

  // If string, search directly
  if (typeof data === 'string') {
    const match = data.match(jwtRegex);
    return match ? match[0] : null;
  }

  // If object, check common payload keys first
  if (typeof data === 'object') {
    const commonKeys = [
      'token', 'access_token', 'accessToken', 'jwt', 'id_token', 
      'authorization', 'bearer'
    ];

    // Direct check
    for (const key of commonKeys) {
      if (data[key] && typeof data[key] === 'string') {
        const match = data[key].match(jwtRegex);
        if (match) return match[0];
        if (data[key].length > 20 && !data[key].includes(' ')) return data[key];
      }
    }

    // Nested 'data' check
    if (data.data && typeof data.data === 'object') {
      for (const key of commonKeys) {
        if (data.data[key] && typeof data.data[key] === 'string') {
          const match = data.data[key].match(jwtRegex);
          if (match) return match[0];
          if (data.data[key].length > 20 && !data.data[key].includes(' ')) return data.data[key];
        }
      }
    }

    // Deep search in object string values
    try {
      const jsonString = JSON.stringify(data);
      const match = jsonString.match(jwtRegex);
      if (match) return match[0];
    } catch {
      // ignore
    }
  }

  return null;
}
```

- [ ] **Step 2: Commit utility**

```bash
git add src/utils/tokenExtractor.js
git commit -m "feat: add extractJwtToken utility for response auto-detection"
```

---

### Task 2: Extend Storage Service for Collection Tokens

**Files:**
- Modify: `src/services/storageService.js`

**Interfaces:**
- Produces: `getCollectionToken(domain)`, `setCollectionToken(domain, token)`, `removeCollectionToken(domain)`, `getAllCollectionTokens()`

- [ ] **Step 1: Add collection token helper functions to `src/services/storageService.js`**

Add at the end of `src/services/storageService.js`:

```javascript
const COLLECTION_TOKENS_KEY = 'api_tester_collection_tokens';

export function getAllCollectionTokens() {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(COLLECTION_TOKENS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getCollectionToken(domain) {
  if (!domain) return '';
  const tokens = getAllCollectionTokens();
  return tokens[domain] || '';
}

export function setCollectionToken(domain, token) {
  if (!domain) return getAllCollectionTokens();
  const tokens = getAllCollectionTokens();
  if (!token || !token.trim()) {
    delete tokens[domain];
  } else {
    tokens[domain] = token.trim();
  }
  safeSetItem(COLLECTION_TOKENS_KEY, tokens);
  return tokens;
}

export function removeCollectionToken(domain) {
  return setCollectionToken(domain, '');
}
```

- [ ] **Step 2: Commit storage changes**

```bash
git add src/services/storageService.js
git commit -m "feat: add collection token storage functions"
```

---

### Task 3: Create Auth Editor Component

**Files:**
- Create: `src/components/AuthEditor.jsx`

**Interfaces:**
- Consumes: `authMode`, `customToken`, `activeDomain`, `collectionToken`, `onAuthModeChange`, `onCustomTokenChange`

- [ ] **Step 1: Create `src/components/AuthEditor.jsx`**

```jsx
import { Key, Shield, ShieldOff, Check } from 'lucide-react';

export default function AuthEditor({
  authMode = 'inherit', // 'inherit' | 'custom' | 'none'
  customToken = '',
  activeDomain = '',
  collectionToken = '',
  onAuthModeChange,
  onCustomTokenChange
}) {
  return (
    <div style={{ padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Key size={16} style={{ color: 'var(--accent-indigo)' }} />
        <span>Authorization Header Settings</span>
      </div>

      {/* Auth Mode Select Options */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {/* Option 1: Inherit Collection Key (Default) */}
        <label 
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            border: authMode === 'inherit' ? '1px solid var(--accent-indigo)' : '1px solid var(--border-color)',
            backgroundColor: authMode === 'inherit' ? 'var(--accent-indigo-alpha)' : 'var(--bg-primary)',
            cursor: 'pointer'
          }}
        >
          <input
            type="radio"
            name="authMode"
            checked={authMode === 'inherit'}
            onChange={() => onAuthModeChange('inherit')}
            style={{ marginTop: '2px' }}
          />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Shield size={14} style={{ color: 'var(--accent-cyan)' }} />
              <span>🔑 Use Collection Key (Default)</span>
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Automatically injects <code style={{ color: 'var(--accent-cyan)' }}>Authorization: Bearer &lt;collection_token&gt;</code> for domain: <strong>{activeDomain || 'Active Domain'}</strong>
            </div>
            {collectionToken ? (
              <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: 'var(--status-2xx)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Check size={12} />
                <span className="font-mono">Active Key: {collectionToken.substring(0, 24)}...</span>
              </div>
            ) : (
              <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                (No token stored yet for this collection. Execute login API to auto-fetch or set in Sidebar)
              </div>
            )}
          </div>
        </label>

        {/* Option 2: Custom Key */}
        <label 
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            border: authMode === 'custom' ? '1px solid var(--accent-indigo)' : '1px solid var(--border-color)',
            backgroundColor: authMode === 'custom' ? 'var(--accent-indigo-alpha)' : 'var(--bg-primary)',
            cursor: 'pointer'
          }}
        >
          <input
            type="radio"
            name="authMode"
            checked={authMode === 'custom'}
            onChange={() => onAuthModeChange('custom')}
            style={{ marginTop: '2px' }}
          />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>
              ✏️ Enter Custom Key / Token
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem', marginBottom: '0.5rem' }}>
              Override collection token with a custom token string. <code style={{ color: 'var(--accent-indigo)' }}>Bearer</code> prefix will be added automatically.
            </div>
            {authMode === 'custom' && (
              <input
                type="text"
                className="input input-mono"
                placeholder="Paste JWT token string (e.g. eyJhbGci...)"
                value={customToken}
                onChange={(e) => onCustomTokenChange(e.target.value)}
                style={{ fontSize: '0.8rem' }}
              />
            )}
          </div>
        </label>

        {/* Option 3: No Auth */}
        <label 
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.75rem',
            padding: '0.75rem',
            borderRadius: 'var(--radius-md)',
            border: authMode === 'none' ? '1px solid var(--accent-indigo)' : '1px solid var(--border-color)',
            backgroundColor: authMode === 'none' ? 'var(--accent-indigo-alpha)' : 'var(--bg-primary)',
            cursor: 'pointer'
          }}
        >
          <input
            type="radio"
            name="authMode"
            checked={authMode === 'none'}
            onChange={() => onAuthModeChange('none')}
            style={{ marginTop: '2px' }}
          />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <ShieldOff size={14} style={{ color: 'var(--text-muted)' }} />
              <span>🚫 No Authorization Header</span>
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Do not send any automatic Authorization header for this API request.
            </div>
          </div>
        </label>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit AuthEditor component**

```bash
git add src/components/AuthEditor.jsx
git commit -m "feat: add AuthEditor component for header auth selection"
```

---

### Task 4: Add Response Header Token Button in `ResponseViewer.jsx`

**Files:**
- Modify: `src/components/ResponseViewer.jsx`

- [ ] **Step 1: Import `extractJwtToken` in `src/components/ResponseViewer.jsx`**

Add import:
```javascript
import { extractJwtToken } from '../utils/tokenExtractor';
import { Key } from 'lucide-react';
```

- [ ] **Step 2: Render Token Detected button in metadata bar**

Inside `ResponseViewer`:
Extract token from response:
```javascript
const detectedToken = response ? extractJwtToken(response.data) : null;
const [tokenSaved, setTokenSaved] = useState(false);

const handleSaveDetectedToken = () => {
  if (!detectedToken || !onSaveToken) return;
  onSaveToken(detectedToken);
  setTokenSaved(true);
  setTimeout(() => setTokenSaved(false), 2500);
};
```

Render token button in metadata bar next to Proxy badge:
```jsx
{detectedToken && (
  <button
    type="button"
    className="btn"
    onClick={handleSaveDetectedToken}
    style={{
      fontSize: '0.75rem',
      padding: '0.25rem 0.6rem',
      backgroundColor: tokenSaved ? 'var(--status-2xx-bg)' : 'rgba(168, 85, 247, 0.15)',
      color: tokenSaved ? 'var(--status-2xx)' : '#A855F7',
      border: tokenSaved ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(168, 85, 247, 0.4)',
      fontWeight: 600
    }}
    title="JWT Token detected in response! Click to save as Collection Key."
  >
    <Key size={13} />
    <span>{tokenSaved ? '🔑 Key Saved to Collection!' : '🔑 Token Detected'}</span>
  </button>
)}
```

- [ ] **Step 3: Commit ResponseViewer updates**

```bash
git add src/components/ResponseViewer.jsx
git commit -m "feat: add response header token button in ResponseViewer"
```

---

### Task 5: Add Collection Token Indicator & Modal in `Sidebar.jsx`

**Files:**
- Modify: `src/components/Sidebar.jsx`

- [ ] **Step 1: Render `🔑 Token` badge on Domain Groups in `Sidebar.jsx`**

Accept `collectionTokens`, `onSetCollectionToken`, `onRemoveCollectionToken` props in `Sidebar`.
For each Domain Group:
Check if `collectionTokens[group.domain]` exists.
If active, render key badge `🔑 Key Active`.
Add modal/prompt or dropdown button to view, edit, or remove collection token.

- [ ] **Step 2: Commit Sidebar updates**

```bash
git add src/components/Sidebar.jsx
git commit -m "feat: add collection token status indicator in Sidebar"
```

---

### Task 6: Integrate Collection JWT Flow in `App.jsx`

**Files:**
- Modify: `src/App.jsx`

- [ ] **Step 1: Connect Auth state & Tab in `App.jsx`**

Add `authTab` to active tabs: `'params' | 'headers' | 'body' | 'auth'`.
Add state `authMode` ('inherit' | 'custom' | 'none') and `customToken`.
Add state `collectionTokens` (loaded from `getAllCollectionTokens()`).

- [ ] **Step 2: Inject `Authorization` header in `handleSendRequest()`**

Before sending request:
Extract domain from `url`.
Check auth mode:
- If `authMode === 'inherit'`: get token for domain. If token exists, format `Bearer <token>` and inject/override `Authorization` header.
- If `authMode === 'custom'` and `customToken`: format `Bearer <customToken>` (auto-prefix `Bearer ` if missing) and inject `Authorization` header.
- If `authMode === 'none'`: ensure `Authorization` header is removed.

When response returns:
Run `extractJwtToken(res.data)`. If token found:
Call `setCollectionToken(domain, token)` and update `collectionTokens` state!

- [ ] **Step 3: Verify build and test flow**

Run `npm run build` to confirm clean compilation.

- [ ] **Step 4: Commit `App.jsx` updates**

```bash
git add src/App.jsx
git commit -m "feat: integrate Collection JWT token flow and header injection in App"
```

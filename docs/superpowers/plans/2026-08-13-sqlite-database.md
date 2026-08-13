# SQLite Database Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement native SQLite database storage (`data/api_tester.db`) using Node.js `node:sqlite` in Vite middleware, providing permanent disk persistence for collections, requests, response payloads, and tokens.

**Architecture:** Create SQLite database manager in Vite middleware (`vite.config.js`), expose `/_db/*` endpoints, adapt `storageService.js` to communicate asynchronously with `/_db/*`, and update `App.jsx` to sync state on mount.

**Tech Stack:** Node.js `node:sqlite` (DatabaseSync), Express-style middleware, React async state.

## Global Constraints
- Use native `node:sqlite` module available in Node v24.
- Create `data/api_tester.db` file automatically if it doesn't exist.
- Ensure fallback to `localStorage` if backend is unreachable.

---

### Task 1: Create SQLite Middleware in `vite.config.js`

**Files:**
- Create/Modify: `vite.config.js`

**Interfaces:**
- Endpoints: `GET /_db/collections`, `POST /_db/requests`, `DELETE /_db/requests/:id`, `DELETE /_db/domain-groups/:domain`, `GET /_db/tokens`, `POST /_db/tokens`, `DELETE /_db/tokens/:domain`

- [ ] **Step 1: Initialize SQLite Database & Tables in `vite.config.js`**

Add `import { DatabaseSync } from 'node:sqlite';` and `import fs from 'node:fs';` and `import path from 'node:path';` at top of `vite.config.js`.

Setup DB initialization:
```javascript
const dbDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
const dbPath = path.join(dbDir, 'api_tester.db');
const db = new DatabaseSync(dbPath);

// Initialize Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS collections (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS requests (
    id TEXT PRIMARY KEY,
    collection_id TEXT,
    domain TEXT NOT NULL,
    method TEXT NOT NULL,
    url TEXT NOT NULL,
    headers TEXT,
    params TEXT,
    body TEXT,
    body_type TEXT,
    last_response TEXT,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tokens (
    domain TEXT PRIMARY KEY,
    token TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);
```

- [ ] **Step 2: Add `/_db` API Middleware in `vite.config.js`**

Handle endpoints:
- `GET /_db/data`: returns `{ collections, collectionTokens }`
- `POST /_db/requests`: inserts/updates request row & default collection.
- `DELETE /_db/requests`: deletes request row.
- `DELETE /_db/domain-groups`: deletes domain requests.
- `POST /_db/tokens`: inserts/updates token.
- `DELETE /_db/tokens`: deletes token.

- [ ] **Step 3: Commit `vite.config.js` changes**

```bash
git add vite.config.js
git commit -m "feat: add native SQLite database middleware in vite.config.js"
```

---

### Task 2: Adapt `storageService.js` for Async SQLite Backend

**Files:**
- Modify: `src/services/storageService.js`

- [ ] **Step 1: Update `getCollections`, `autoSaveToCollection`, `deleteCollectionRequest`, `deleteDomainCollectionGroup`, `getAllCollectionTokens`, `setCollectionToken`, `removeCollectionToken` in `src/services/storageService.js`**

Add async endpoints fetchers with fallback to `localStorage`.

```javascript
export async function getCollectionsAsync() {
  try {
    const res = await fetch('/_db/data');
    if (res.ok) {
      const data = await res.json();
      safeSetItem(COLLECTIONS_KEY, data.collections || []);
      if (data.collectionTokens) {
        safeSetItem(COLLECTION_TOKENS_KEY, data.collectionTokens);
      }
      return data.collections || [];
    }
  } catch {
    // fallback
  }
  return getCollections();
}

export async function autoSaveToCollectionAsync(item) {
  try {
    const res = await fetch('/_db/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    });
    if (res.ok) {
      const data = await res.json();
      safeSetItem(COLLECTIONS_KEY, data.collections || []);
      return data.collections || [];
    }
  } catch {}
  return autoSaveToCollection(item);
}

export async function deleteCollectionRequestAsync(reqId) {
  try {
    const res = await fetch(`/_db/requests?id=${encodeURIComponent(reqId)}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      const data = await res.json();
      safeSetItem(COLLECTIONS_KEY, data.collections || []);
      return data.collections || [];
    }
  } catch {}
  return deleteCollectionRequest(reqId);
}

export async function deleteDomainCollectionGroupAsync(domain) {
  try {
    const res = await fetch(`/_db/domain-groups?domain=${encodeURIComponent(domain)}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      const data = await res.json();
      safeSetItem(COLLECTIONS_KEY, data.collections || []);
      return data.collections || [];
    }
  } catch {}
  return deleteDomainCollectionGroup(domain);
}

export async function getAllCollectionTokensAsync() {
  try {
    const res = await fetch('/_db/data');
    if (res.ok) {
      const data = await res.json();
      return data.collectionTokens || {};
    }
  } catch {}
  return getAllCollectionTokens();
}

export async function setCollectionTokenAsync(domain, token) {
  try {
    const res = await fetch('/_db/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ domain, token })
    });
    if (res.ok) {
      const data = await res.json();
      safeSetItem(COLLECTION_TOKENS_KEY, data.collectionTokens || {});
      return data.collectionTokens || {};
    }
  } catch {}
  return setCollectionToken(domain, token);
}

export async function removeCollectionTokenAsync(domain) {
  try {
    const res = await fetch(`/_db/tokens?domain=${encodeURIComponent(domain)}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      const data = await res.json();
      safeSetItem(COLLECTION_TOKENS_KEY, data.collectionTokens || {});
      return data.collectionTokens || {};
    }
  } catch {}
  return removeCollectionToken(domain);
}
```

- [ ] **Step 2: Commit `storageService.js` updates**

```bash
git add src/services/storageService.js
git commit -m "feat: adapt storageService for async SQLite backend API calls"
```

---

### Task 3: Update `App.jsx` to Sync State with SQLite DB

**Files:**
- Modify: `src/App.jsx`

- [ ] **Step 1: Fetch initial collections & tokens on mount in `App.jsx`**

```javascript
useEffect(() => {
  async function loadDbData() {
    const colls = await getCollectionsAsync();
    setCollectionsList(colls);
    const tokens = await getAllCollectionTokensAsync();
    setCollectionTokens(tokens);
  }
  loadDbData();
}, []);
```

- [ ] **Step 2: Update `handleSendRequest`, `handleDeleteCollectionRequest`, `handleDeleteDomainGroup`, token handlers to use async SQLite functions**

- [ ] **Step 3: Test build & verify SQLite data persistence**

Run `npm run build` and verify `data/api_tester.db` file is created and populated.

- [ ] **Step 4: Commit `App.jsx` updates**

```bash
git add src/App.jsx
git commit -m "feat: integrate SQLite database async state syncing in App"
```

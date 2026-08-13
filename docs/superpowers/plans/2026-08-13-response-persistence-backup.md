# Response Persistence & Local Backup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Persist response payloads alongside collection requests in localStorage and provide JSON backup export/import functionality.

**Architecture:** Extend `storageService.js` to handle `lastResponse` fields and backup export/import helpers, update `Header.jsx` with Export/Import UI buttons, and update `App.jsx` to load saved responses when selecting items and sync backup data.

**Tech Stack:** React, Vanilla JS, Web File API (Blob / FileReader).

## Global Constraints
- Do not add external dependencies.
- Ensure JSON backup files are properly formatted with timestamps.
- Maintain XSS and JSON parsing safety.

---

### Task 1: Extend `storageService.js` for Response Persistence & Backup

**Files:**
- Modify: `src/services/storageService.js`

**Interfaces:**
- Produces: `exportBackupData()`, `importBackupData(jsonString)`

- [ ] **Step 1: Update `autoSaveToCollection` in `src/services/storageService.js`**

Include `lastResponse` in item map:
```javascript
lastResponse: item.lastResponse || r.lastResponse || null
```

- [ ] **Step 2: Add `exportBackupData` and `importBackupData` functions**

```javascript
export function exportBackupData() {
  const collections = getCollections();
  const collectionTokens = getAllCollectionTokens();
  const history = getHistory();

  return {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    collections,
    collectionTokens,
    history
  };
}

export function importBackupData(backupObj) {
  if (!backupObj || typeof backupObj !== 'object') return false;

  if (Array.isArray(backupObj.collections)) {
    safeSetItem(COLLECTIONS_KEY, backupObj.collections);
  }

  if (backupObj.collectionTokens && typeof backupObj.collectionTokens === 'object') {
    safeSetItem(COLLECTION_TOKENS_KEY, backupObj.collectionTokens);
  }

  if (Array.isArray(backupObj.history)) {
    safeSetItem(HISTORY_KEY, backupObj.history);
  }

  return true;
}
```

- [ ] **Step 3: Commit storage updates**

```bash
git add src/services/storageService.js
git commit -m "feat: add response payload persistence and backup export/import helpers"
```

---

### Task 2: Add Export & Import Backup Buttons in `Header.jsx`

**Files:**
- Modify: `src/components/Header.jsx`

- [ ] **Step 1: Import icons and add Export/Import handlers in `src/components/Header.jsx`**

Import `Download`, `Upload` from `lucide-react`.
Add props `onExportBackup`, `onImportBackup`.
Add hidden `<input type="file" accept=".json" />` for import.

Render Export and Import buttons in Header action bar:
```jsx
<button
  type="button"
  className="btn btn-secondary"
  onClick={onExportBackup}
  style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem' }}
  title="Export all collections, responses, and tokens to local JSON file"
>
  <Download size={14} />
  <span>Export Backup</span>
</button>

<label
  className="btn btn-secondary"
  style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem', cursor: 'pointer' }}
  title="Import backup JSON file"
>
  <Upload size={14} />
  <span>Import Backup</span>
  <input
    type="file"
    accept=".json"
    style={{ display: 'none' }}
    onChange={handleFileImport}
  />
</label>
```

- [ ] **Step 2: Commit Header updates**

```bash
git add src/components/Header.jsx
git commit -m "feat: add Export and Import backup buttons in Header"
```

---

### Task 3: Integrate Response Persistence and Backup Handlers in `App.jsx`

**Files:**
- Modify: `src/App.jsx`

- [ ] **Step 1: Pass `lastResponse` in `handleSendRequest`**

In `App.jsx`:
```javascript
const reqItem = {
  id: activeRequestId || undefined,
  method,
  url: fullUrl,
  headers,
  params: queryParams,
  body: finalBody,
  bodyType,
  status: res.status,
  statusText: res.statusText,
  timeMs: res.timeMs,
  lastResponse: res,
  timestamp: new Date().toISOString()
};
```

- [ ] **Step 2: Restore `lastResponse` in `handleSelectRequest`**

```javascript
const handleSelectRequest = (req) => {
  if (!req) return;
  setActiveRequestId(req.id || null);
  if (req.method) setMethod(req.method);
  if (req.url) setUrl(req.url);
  if (req.headers && Array.isArray(req.headers)) setHeaders(req.headers);
  if (req.params && Array.isArray(req.params)) setQueryParams(req.params);
  if (req.body !== undefined) setBody(req.body);
  if (req.bodyType) setBodyType(req.bodyType);
  if (req.lastResponse) {
    setResponse(req.lastResponse);
  } else {
    setResponse(null);
  }
};
```

- [ ] **Step 3: Implement `handleExportBackup` and `handleImportBackup` in `App.jsx`**

```javascript
const handleExportBackup = () => {
  const backup = exportBackupData();
  const jsonStr = JSON.stringify(backup, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  a.href = url;
  a.download = `api-tester-backup-${dateStr}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

const handleImportBackup = (backupObj) => {
  const success = importBackupData(backupObj);
  if (success) {
    setCollectionsList(getCollections());
    setCollectionTokens(getAllCollectionTokens());
    alert('Backup imported successfully!');
  } else {
    alert('Invalid backup file format.');
  }
};
```

- [ ] **Step 4: Test build and verify persistence**

Run `npm run build` to confirm 0 compilation errors.

- [ ] **Step 5: Commit `App.jsx` updates**

```bash
git add src/App.jsx
git commit -m "feat: integrate response persistence and backup handlers in App"
```

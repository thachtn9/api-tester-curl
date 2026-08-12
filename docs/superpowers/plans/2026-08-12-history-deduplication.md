# History Request Deduplication Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deduplicate request history items in `storageService.js` by removing any existing item with identical method, url, bodyType, body, headers, and params, and putting the new execution item at the top.

**Architecture:** Add helper comparison functions `areKeyValuesEqual` and `isSameRequest` in `src/services/storageService.js` and update `saveHistory` to filter out matching duplicate entries prior to prepending the new request.

**Tech Stack:** JavaScript (ES modules), localStorage API.

## Global Constraints

- Preserve all existing exports (`getHistory`, `saveHistory`, `clearHistory`, `getCollections`, `saveCollection`, `deleteCollection`).
- Deep compare `method` (case-insensitive), `url`, `bodyType`, `body`, active `headers`, and active `params`.
- Prepend new execution item to top and cap at `MAX_HISTORY_ITEMS` (100).

---

### Task 1: Add comparison helpers and update `saveHistory` in `storageService.js`

**Files:**
- Modify: `src/services/storageService.js:42-54`

**Interfaces:**
- Consumes: `safeGetItem`, `safeGetItem`, `HISTORY_KEY`, `MAX_HISTORY_ITEMS`
- Produces: `saveHistory(item)` (returns deduplicated updated history array)

- [ ] **Step 1: Inspect `src/services/storageService.js` to ensure imports/exports match**

- [ ] **Step 2: Add `areKeyValuesEqual` and `isSameRequest` helper functions to `src/services/storageService.js`**

```javascript
function areKeyValuesEqual(arr1 = [], arr2 = []) {
  const active1 = (arr1 || []).filter(item => item && item.enabled !== false && item.key && item.key.trim() !== '');
  const active2 = (arr2 || []).filter(item => item && item.enabled !== false && item.key && item.key.trim() !== '');
  if (active1.length !== active2.length) return false;
  return active1.every((item1, idx) => {
    const item2 = active2[idx];
    return item1.key.trim() === item2.key.trim() && (item1.value || '') === (item2.value || '');
  });
}

export function isSameRequest(req1, req2) {
  if (!req1 || !req2) return false;
  if ((req1.method || '').toUpperCase() !== (req2.method || '').toUpperCase()) return false;
  if ((req1.url || '').trim() !== (req2.url || '').trim()) return false;
  if ((req1.bodyType || 'none') !== (req2.bodyType || 'none')) return false;
  if ((req1.body || '').trim() !== (req2.body || '').trim()) return false;
  
  if (!areKeyValuesEqual(req1.headers, req2.headers)) return false;
  if (!areKeyValuesEqual(req1.params, req2.params)) return false;
  
  return true;
}
```

- [ ] **Step 3: Update `saveHistory(item)` in `src/services/storageService.js`**

```javascript
export function saveHistory(item) {
  if (!item) return getHistory();
  const history = getHistory();
  const historyItem = {
    id: item.id || Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7),
    timestamp: item.timestamp || new Date().toISOString(),
    ...item
  };

  const filteredHistory = history.filter(existing => !isSameRequest(existing, historyItem));
  const updated = [historyItem, ...filteredHistory].slice(0, MAX_HISTORY_ITEMS);
  safeSetItem(HISTORY_KEY, updated);
  return updated;
}
```

- [ ] **Step 4: Run linter / build check to verify syntax correctness**

Run: `npm run lint` or `npx oxlint`
Expected: No errors.

- [ ] **Step 5: Commit changes**

```bash
git add docs/ src/services/storageService.js
git commit -m "feat: deduplicate identical requests in history storage"
```

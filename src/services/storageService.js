/**
 * Storage service managing request history and collections in localStorage.
 */

const HISTORY_KEY = 'api_tester_history';
const COLLECTIONS_KEY = 'api_tester_collections';
const MAX_HISTORY_ITEMS = 100;

function safeGetItem(key) {
  try {
    if (typeof localStorage === 'undefined') return [];
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error(`Failed to read ${key} from localStorage:`, e);
    return [];
  }
}

function safeSetItem(key, value) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Failed to write ${key} to localStorage:`, e);
  }
}

/**
 * Retrieves all stored request history items.
 * @returns {Array} List of history items
 */
export function getHistory() {
  return safeGetItem(HISTORY_KEY);
}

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

/**
 * Saves a request item to history (prepends to list, deduplicates, caps at MAX_HISTORY_ITEMS).
 * @param {Object} item 
 * @returns {Array} Updated history list
 */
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

/**
 * Clears all history items from localStorage.
 * @returns {Array} Empty array
 */
export function clearHistory() {
  safeSetItem(HISTORY_KEY, []);
  return [];
}

/**
 * Retrieves all stored collection items.
 * @returns {Array} List of collection objects
 */
export function getCollections() {
  return safeGetItem(COLLECTIONS_KEY);
}

/**
 * Saves or updates a collection object.
 * @param {Object} item - Collection object { id, name, requests: [] }
 * @returns {Array} Updated list of collections
 */
export function saveCollection(item) {
  if (!item) return getCollections();
  const collections = getCollections();
  const collectionId = item.id || Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7);
  const collectionItem = {
    ...item,
    id: collectionId,
    updatedAt: new Date().toISOString()
  };

  const existingIndex = collections.findIndex(c => c.id === collectionId);
  let updated;
  if (existingIndex >= 0) {
    updated = [...collections];
    updated[existingIndex] = collectionItem;
  } else {
    updated = [...collections, collectionItem];
  }

  safeSetItem(COLLECTIONS_KEY, updated);
  return updated;
}

/**
 * Deletes a collection by ID.
 * @param {string} id 
 * @returns {Array} Updated list of collections
 */
export function deleteCollection(id) {
  const collections = getCollections();
  const updated = collections.filter(c => c.id !== id);
  safeSetItem(COLLECTIONS_KEY, updated);
  return updated;
}

/**
 * Deletes a single request from collections by request ID.
 * @param {string} reqId 
 * @returns {Array} Updated list of collections
 */
export function deleteCollectionRequest(reqId) {
  const collections = getCollections();
  const updated = collections.map(coll => {
    if (!coll.requests || !Array.isArray(coll.requests)) return coll;
    const filteredReqs = coll.requests.filter(r => (r.id || r.url) !== reqId);
    return { ...coll, requests: filteredReqs };
  }).filter(coll => (coll.requests ? coll.requests.length > 0 : coll.id !== reqId));

  safeSetItem(COLLECTIONS_KEY, updated);
  return updated;
}

/**
 * Deletes all requests matching a domain from collections.
 * @param {string} domain 
 * @returns {Array} Updated list of collections
 */
export function deleteDomainCollectionGroup(domain) {
  const extractDomain = (url) => {
    if (!url || typeof url !== 'string' || !url.trim()) return 'Other';
    try {
      const rawUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : 'http://' + url.trim();
      const parsed = new URL(rawUrl);
      return parsed.host || parsed.hostname || 'Other';
    } catch {
      return 'Other';
    }
  };

  const collections = getCollections();
  const updated = collections.map(coll => {
    if (!coll.requests || !Array.isArray(coll.requests)) return coll;
    const filteredReqs = coll.requests.filter(r => extractDomain(r.url) !== domain);
    return { ...coll, requests: filteredReqs };
  }).filter(coll => (coll.requests ? coll.requests.length > 0 : false));

  safeSetItem(COLLECTIONS_KEY, updated);
  return updated;
}

/**
 * Auto-saves or replaces a request in collections matching ID or URL.
 * Replaces ALL matching collection requests (including updated body, headers, params) or adds new.
 * @param {Object} item - Request item object
 * @returns {Array} Updated collections array
 */
export function autoSaveToCollection(item) {
  if (!item || (!item.url && !item.id)) return getCollections();
  const collections = getCollections();

  const targetId = item.id;
  const targetUrl = item.url ? item.url.trim().toLowerCase() : '';
  const targetMethod = (item.method || 'GET').toUpperCase();

  let updatedCount = 0;

  // Update matching requests in existing collections
  const updatedCollections = collections.map(coll => {
    if (!coll.requests || !Array.isArray(coll.requests)) return coll;

    let hasMatch = false;
    const updatedReqs = coll.requests.map(r => {
      const isIdMatch = Boolean(targetId && r.id === targetId);
      const isUrlMatch = Boolean(targetUrl && r.url && r.url.trim().toLowerCase() === targetUrl && (r.method || 'GET').toUpperCase() === targetMethod);

      if (isIdMatch || isUrlMatch) {
        hasMatch = true;
        updatedCount++;
        return {
          ...r,
          id: r.id || targetId || Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7),
          method: targetMethod,
          url: item.url ? item.url.trim() : r.url,
          headers: item.headers || [],
          params: item.params || [],
          body: item.body !== undefined ? item.body : '',
          bodyType: item.bodyType || 'json',
          lastResponse: item.lastResponse || r.lastResponse || null,
          timestamp: new Date().toISOString()
        };
      }
      return r;
    });

    if (hasMatch) {
      return { ...coll, requests: updatedReqs, updatedAt: new Date().toISOString() };
    }
    return coll;
  });

  if (updatedCount > 0) {
    safeSetItem(COLLECTIONS_KEY, updatedCollections);
    return updatedCollections;
  }

  // If not found in any existing collection, add to default collection
  const newItem = {
    id: targetId || Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7),
    name: `${targetMethod} ${item.url ? item.url.trim() : 'New Request'}`,
    method: targetMethod,
    url: item.url ? item.url.trim() : '',
    headers: item.headers || [],
    params: item.params || [],
    body: item.body !== undefined ? item.body : '',
    bodyType: item.bodyType || 'json',
    lastResponse: item.lastResponse || null,
    timestamp: new Date().toISOString()
  };

  // If there's an existing collection, add to the first collection
  if (collections.length > 0) {
    const firstColl = collections[0];
    const newReqs = [newItem, ...(firstColl.requests || [])];
    const newColls = [...collections];
    newColls[0] = { ...firstColl, requests: newReqs, updatedAt: new Date().toISOString() };
    safeSetItem(COLLECTIONS_KEY, newColls);
    return newColls;
  }

  // Otherwise create a new default collection
  return saveCollection({
    name: 'API Collection',
    requests: [newItem]
  });
}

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

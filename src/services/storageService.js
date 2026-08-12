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

/**
 * Saves a request item to history (prepends to list, caps at MAX_HISTORY_ITEMS).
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

  const updated = [historyItem, ...history].slice(0, MAX_HISTORY_ITEMS);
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

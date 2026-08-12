# Design Spec: History Request Deduplication

## Goal
Update the request history storage mechanism so that when an identical request is executed, it updates the existing entry and moves it to the top of the history list instead of appending a new row.

## Requirements
- Identify duplicate requests using a strict deep matching criterion (Method, URL, Body, BodyType, active Headers, and active Params).
- If a matching request exists in history, remove the old entry and prepend the newly executed request (with updated timestamp, response status, execution time, etc.) to the top of the history list.
- Keep the max history items cap at 100 (`MAX_HISTORY_ITEMS`).

## Architecture & Implementation Details

### `src/services/storageService.js`

1. **Helper `areKeyValuesEqual(arr1, arr2)`**:
   Filters items where `enabled !== false` and `key` is non-empty. Compares `key` and `value` pairs in order.

2. **Helper `isSameRequest(req1, req2)`**:
   Compares:
   - `method` (case-insensitive)
   - `url` (trimmed string comparison)
   - `bodyType`
   - `body` (trimmed string comparison)
   - active `headers` via `areKeyValuesEqual`
   - active `params` via `areKeyValuesEqual`

3. **`saveHistory(item)`**:
   - Retrieves history from `localStorage`.
   - Filters out any entry matching `isSameRequest(existing, item)`.
   - Prepends the new `historyItem` to the filtered array.
   - Truncates array to `MAX_HISTORY_ITEMS`.
   - Saves to `localStorage` and returns the updated array.

## Testing Strategy
- Manual test in browser / unit test if test setup exists.
- Send a request once -> appears in history.
- Send the exact same request again -> history length remains same, timestamp & status update, item stays on top.
- Modify parameter or body and send -> new item added to history.

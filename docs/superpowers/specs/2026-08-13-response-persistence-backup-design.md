# Design Spec: Response Payload Persistence & Local Backup/Restore

## Goal
Persist API response payloads alongside request items in collections so that responses remain visible upon selecting requests or page reloads. Provide export/import capability to save and restore all collections, responses, and collection tokens to/from a local JSON backup file (`api-tester-backup.json`).

## Architecture & Design

### 1. Storage Enhancements (`src/services/storageService.js`)
- Update `autoSaveToCollection(reqItem)` to include `lastResponse: res` inside each saved request object:
  - `lastResponse`: `{ status, statusText, timeMs, sizeKb, data, headers, viaProxy, timestamp }`.
- Export backup helpers:
  - `exportBackupData()`: Aggregates collections, history, and collection tokens into a single serializable object:
    `{ version: '1.0', exportedAt: ISO_STRING, collections, collectionTokens }`.
  - `importBackupData(jsonData)`: Parses JSON, validates structure, replaces/merges current `localStorage` state for collections and tokens, and returns updated state.

### 2. Request Selection Update (`src/App.jsx`)
- In `handleSelectRequest(req)`:
  - Load method, url, headers, params, body, bodyType.
  - If `req.lastResponse` exists, restore `setResponse(req.lastResponse)` so the saved response appears immediately in `ResponseViewer`.

### 3. Backup Export/Import Buttons in Header (`src/components/Header.jsx`)
- Add **Export Backup (📥)** button:
  - Triggers browser file download of `api-tester-backup-YYYY-MM-DD.json`.
- Add **Import Backup (📤)** button:
  - Opens hidden file input for `.json` files.
  - On file select, reads content, calls `importBackupData()`, and updates application state.

## Verification & Testing
- Execute API requests and verify `lastResponse` is persisted.
- Refresh page / select items in sidebar and verify `lastResponse` displays cleanly in `ResponseViewer`.
- Test export backup file generation and importing back into app.

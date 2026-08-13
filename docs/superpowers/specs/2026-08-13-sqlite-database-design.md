# Design Spec: SQLite Database Storage (`api_tester.db`)

## Goal
Replace browser-only `localStorage` with a persistent local SQLite database file (`data/api_tester.db`) managed via a Node.js backend middleware in `vite.config.js`. This allows unlimited response storage capacity, structured querying, and permanent disk persistence.

## Architecture & Database Schema

### 1. Database File & Driver
- File path: `/home/thachtn9/data/THACH/SCRIPT/api-tester-curl/data/api_tester.db`
- Driver: `sqlite3` or `better-sqlite3` / native SQLite module in Node environment.

### 2. Schema Definitions
```sql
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
  headers TEXT, -- JSON string
  params TEXT,  -- JSON string
  body TEXT,
  body_type TEXT,
  last_response TEXT, -- JSON string of full response payload
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tokens (
  domain TEXT PRIMARY KEY,
  token TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
```

### 3. Backend Middleware Endpoints (`/_db/*` in `vite.config.js`)
- `GET /_db/collections`: Returns list of collections with nested requests & saved responses.
- `POST /_db/requests`: Upserts request item (including `last_response`).
- `DELETE /_db/requests/:id`: Deletes single request by ID.
- `DELETE /_db/domain-groups/:domain`: Deletes all requests matching a domain.
- `GET /_db/tokens`: Returns map of domain -> token.
- `POST /_db/tokens`: Upserts domain token.
- `DELETE /_db/tokens/:domain`: Deletes domain token.

### 4. Storage Service Adaptation (`src/services/storageService.js`)
- Update functions to perform async fetch calls to `/_db/*`.
- Provide fallback to `localStorage` if backend DB endpoints are unavailable.

## Verification & Testing
- Send API requests and verify rows inserted/updated in `data/api_tester.db`.
- Restart Vite dev server, perform page reload, and confirm collections, requests, saved responses, and tokens load directly from SQLite file.

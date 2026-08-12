# Design Spec: Grouping Collections by API Domain

## Goal
Group all saved requests in the **Collections** sidebar tab dynamically by their API Domain (e.g., `jsonplaceholder.typicode.com`, `api.github.com`, `localhost:3000`).

## Requirements
- Parse the domain (hostname + port if applicable) from each request's URL.
- Automatically group saved collection requests into domain folders.
- Render each domain folder with a `Globe` icon, domain name, request count, expand/collapse state, and action buttons.
- Allow selecting requests to load into the main editor.
- Allow deleting individual requests or an entire domain group.
- Support search filtering by domain name or request details (method/url/name).

## Architecture Details

### 1. `src/utils/domainHelper.js` (or helper function in `Sidebar.jsx` / `storageService.js`)
Helper `extractDomain(url)`:
- Extracts `host` (hostname + port) from URL string.
- Returns `'Other'` if parsing fails or URL is empty.

### 2. `src/components/Sidebar.jsx`
- Extract all requests from `collections`.
- Group requests by domain into `domainGroups = { [domain]: [req1, req2, ...] }`.
- Render domain groups in the Collections tab:
  - Header: `Globe` icon + `domainName` + `(requests.length)`
  - Expanded body: List of request items (Method badge, URL path / name, Delete button)
- Deletion callbacks: delete single request by ID or delete entire domain group.

### 3. `src/App.jsx`
- Handle deleting a request from a collection or deleting an entire domain group.
- `handleDeleteCollectionRequest(reqId)` / `handleDeleteDomainGroup(domain)`

# Design Spec: Collection JWT Token Auto-Extraction & Authorization Inheritance

## Goal
Automate authentication handling across API collections by automatically detecting JWT tokens from response payloads, storing them per collection/domain, injecting `Authorization: Bearer <token>` into outgoing collection requests by default, and displaying a token badge/button in the response header bar when a token is detected.

## Key Features & Architecture

### 1. Token Extractor Utility (`src/utils/tokenExtractor.js`)
- `extractJwtToken(responseData)`:
  - Scans response data (object or string) for valid JWT patterns (`eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+`).
  - Checks common token keys: `token`, `access_token`, `accessToken`, `jwt`, `id_token`, `data.token`, `data.accessToken`, `data.jwt`, `data.access_token`.
  - Returns extracted token string or `null`.

### 2. Collection Token Storage Service (`src/services/storageService.js`)
- Persists collection tokens per domain in `localStorage` (`api_tester_collection_tokens`).
- Functions:
  - `getCollectionToken(domain)`: Returns stored token string for a domain.
  - `setCollectionToken(domain, token)`: Saves token for a domain.
  - `removeCollectionToken(domain)`: Deletes token for a domain.
  - `getAllCollectionTokens()`: Returns object map of domain tokens.

### 3. Request Auth Options & Headers
- Add Auth Tab in Request Editor (`src/components/AuthEditor.jsx`):
  - **Auth Mode**:
    - `'inherit'` (Default): Use Collection Key (`Authorization: Bearer <collectionToken>`).
    - `'custom'`: Use custom token typed by user (auto-prefixes `Bearer ` if missing).
    - `'none'`: Disable Authorization header.
- In `handleSendRequest()` (`App.jsx`):
  - Dynamically injects `Authorization` header based on active auth mode and domain token.
  - When response is received, automatically extracts token and updates stored collection token if found.

### 4. Response Viewer Token Button (`src/components/ResponseViewer.jsx`)
- In the top metadata bar of `ResponseViewer`:
  - If a token is detected in `response.data`, display a `🔑 Token Detected` button/badge.
  - Indicates token was auto-saved to the collection domain, and provides a click action to copy or inspect the token.

### 5. Sidebar Collection Token Indicator (`src/components/Sidebar.jsx`)
- Each Domain Group in the Sidebar shows a `🔑` badge if a token is active.
- Includes action to view, copy, edit, or clear the collection token.

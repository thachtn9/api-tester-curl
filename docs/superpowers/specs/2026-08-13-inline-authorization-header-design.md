# Design Spec: Inline Authorization Header & Collection Key Auto-Fallback

## Goal
Remove the separate Auth tab and streamline authentication directly into the Headers tab (`Authorization` header row) and automatic collection token fallback.

## Key Requirements & Architecture

### 1. Tab Bar Simplification (`src/App.jsx`)
- Remove `'auth'` tab option.
- Retain standard tabs: `'params'`, `'headers'`, `'body'`.
- Delete `src/components/AuthEditor.jsx`.

### 2. Inline Authorization Header Logic (`src/components/KeyValueEditor.jsx` & `src/App.jsx`)
- Pass `collectionToken` prop to `KeyValueEditor`.
- For header rows with key `Authorization` (case-insensitive):
  - If `value` is empty and `collectionToken` exists, display placeholder:
    `🔑 Bearer ${collectionToken.substring(0, 16)}... (Collection Key)`
  - Render a small key badge icon `🔑` on the row indicating auto-collection key active.

### 3. Request Execution Logic (`handleSendRequest` in `src/App.jsx`)
- Extract active domain token (`domainToken = getCollectionToken(activeDomain)`).
- Process `activeHeaders`:
  - Find matching `Authorization` header row (case-insensitive):
    - **Row exists & value is non-empty**:
      - Format value: if `value` starts with `Bearer `, use as is; otherwise format as `Bearer ${value}`.
    - **Row exists & value is empty**:
      - If `domainToken` exists, format as `Bearer ${domainToken}`.
  - **No `Authorization` row exists**:
    - If `domainToken` exists, automatically append `Authorization: Bearer ${domainToken}`.

## Verification & Testing
- Test request with empty `Authorization` value -> verifies `Bearer <collectionToken>` is sent.
- Test request with custom token typed (`eyJ...`) -> verifies `Bearer eyJ...` is sent.
- Test request with `Bearer eyJ...` already typed -> verifies no duplicate `Bearer Bearer` occurs.
- Verify clean compilation with `npm run build`.

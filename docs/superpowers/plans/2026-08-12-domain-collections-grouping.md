# Group Collections by API Domain Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the Collections view in the Sidebar to automatically group saved requests by their API domain.

**Architecture:** Group collection requests by domain in `Sidebar.jsx` using a domain extraction utility, rendering collapsible domain cards with individual and bulk deletion capabilities.

**Tech Stack:** React 19, Lucide React icons.

## Global Constraints

- Preserve request selection callback `onSelectRequest`.
- Group requests dynamically by domain parsed from `req.url`.
- Support search filtering across domain names and request properties.

---

### Task 1: Update `Sidebar.jsx` to group collections by API Domain

**Files:**
- Modify: `src/components/Sidebar.jsx`
- Modify: `src/App.jsx`

**Interfaces:**
- Consumes: `collections` prop array of saved collection objects / requests
- Produces: Domain-grouped collection UI in `Sidebar.jsx`

- [ ] **Step 1: Add `extractDomain` helper in `src/components/Sidebar.jsx`**

```javascript
function extractDomain(url) {
  if (!url || typeof url !== 'string' || !url.trim()) return 'Other';
  try {
    const rawUrl = /^https?:\/\//i.test(url.trim()) ? url.trim() : 'http://' + url.trim();
    const parsed = new URL(rawUrl);
    return parsed.host || parsed.hostname || 'Other';
  } catch {
    return 'Other';
  }
}
```

- [ ] **Step 2: Group collections by domain in `Sidebar.jsx`**

Extract all requests from `collections`, group them by `extractDomain(req.url)` into domain objects `{ domainName, requests }`.

- [ ] **Step 3: Update Collections tab rendering in `Sidebar.jsx`**

Render domain folder accordion items with `Globe` icon, domain name, request count, expand/collapse toggles, request item rows, and delete handlers.

- [ ] **Step 4: Update `App.jsx` collection delete handlers if needed**

Ensure single request item deletion or domain deletion removes the items from `collections` and persists to `localStorage`.

- [ ] **Step 5: Run lint & build to verify changes**

Run: `npm run lint && npm run build`
Expected: 0 errors.

- [ ] **Step 6: Commit changes**

```bash
git add src/components/Sidebar.jsx src/App.jsx docs/
git commit -m "feat: group collections by API domain in sidebar"
```

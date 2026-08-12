# Flat 3-Panel Resizable Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement flat 3-column resizable layout in `App.jsx`, `Sidebar.jsx`, `Header.jsx`, `ResponseViewer.jsx`, and `index.css`.

**Architecture:** Add mouse drag state management in `App.jsx` with vertical divider handles between 3 flat panels (Sidebar, Request Builder, Response Viewer), update CSS utility classes for flat styling.

**Tech Stack:** React 19, Vanilla CSS.

## Global Constraints
- Column 1 (Sidebar): Min 200px, Max 500px, default 280px.
- Column 2 (Request Builder): Min 300px, default 480px.
- Column 3 (Response Viewer): Flex 1, Min 300px.
- Smooth mouse drag resize with `col-resize` cursor.

---

### Task 1: Update `index.css` for flat design system

**Files:**
- Modify: `src/index.css`

- [ ] **Step 1: Update CSS rules for flat borders, zero shadows, flat cards, and resizable handle styles**

---

### Task 2: Implement 3-panel resizable layout in `App.jsx`

**Files:**
- Modify: `src/App.jsx`
- Modify: `src/components/Sidebar.jsx`
- Modify: `src/components/Header.jsx`
- Modify: `src/components/ResponseViewer.jsx`

- [ ] **Step 1: Add drag resize mouse handlers and width state in `App.jsx`**
- [ ] **Step 2: Render flat header and 3 side-by-side columns with resize handles in `App.jsx`**
- [ ] **Step 3: Update `Sidebar.jsx` container to fit flat 100% height without margins**
- [ ] **Step 4: Update `Header.jsx` to flat top navbar style**
- [ ] **Step 5: Run linter and build to verify correctness**

Run: `npm run lint && npm run build`
Expected: 0 errors.

- [ ] **Step 6: Commit changes**

```bash
git add src/ docs/
git commit -m "feat: implement flat 3-column resizable layout"
```

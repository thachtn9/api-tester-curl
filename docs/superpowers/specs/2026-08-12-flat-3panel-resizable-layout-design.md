# Design Spec: Flat 3-Panel Resizable Layout

## Goal
Transform the REST API Studio layout into a modern, minimal, flat 3-column layout with draggable resize handles between panels.

## Requirements
1. **Flat Design System**:
   - Flat 1px borders (`1px solid var(--border-color)`), no heavy shadows or floating cards.
   - Clean dark surface palette (`--bg-primary`, `--bg-secondary`, `--panel-surface`).
   - Seamless top header and 3 side-by-side columns.

2. **3-Column Resizable Architecture**:
   - **Column 1 (Sidebar)**: History & Collections grouped by domain. Default width: ~280px (min 200px, max 500px).
   - **Resize Handle 1**: Draggable vertical divider line between Sidebar and Request Builder.
   - **Column 2 (Request Builder)**: Method dropdown, URL input, Send & Save buttons, Params/Headers/Body tabs. Default width: ~480px (min 300px).
   - **Resize Handle 2**: Draggable vertical divider line between Request Builder and Response Viewer.
   - **Column 3 (Response Viewer)**: Status code, Response time, Size, JSON/Raw/Headers response viewer (`flex: 1`, min 300px).

3. **Draggable Handles Interaction**:
   - Mouse down on divider enables active dragging state.
   - `mousemove` updates panel widths smoothly.
   - Cursor changes to `col-resize` while dragging.
   - Text selection disabled during drag.

## Testing & Verification
- Verify layout renders cleanly across screen sizes.
- Drag handle 1 left/right -> Sidebar resizes smoothly within min/max bounds.
- Drag handle 2 left/right -> Request Builder resizes smoothly.
- Run `npm run lint` and `npm run build` to verify 0 build/type errors.

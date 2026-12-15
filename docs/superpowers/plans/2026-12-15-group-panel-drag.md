# Group panel drag Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Visible group chips; reorder them by pointer or keyboard; drag one out to remove it; insert a dropped header where it lands.

**Architecture:** `GroupPanel` wraps its chips in their own `DndContext` + `SortableContext`; a pure `groupInsertIndex` decides where a dropped header goes; `ColumnDndContext` passes the drop's translated rect to `onMove`.

**Tech Stack:** React, `@dnd-kit/core` + `@dnd-kit/sortable`, Tailwind v4, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-15-group-panel-drag-design.md`

## Global Constraints

- Locale keys exactly as the spec lists them; no hard-coded strings.
- No nested interactive elements (axe).
- Minor changeset.

## Review Focus

- A chip dropped on itself or barely moved: no config change, no history entry.
- Header dropped onto an empty panel: grouped as before (index 0).
- Wrapped chips (two lines): insert index follows reading order.
- RTL: the insert index must use the reading direction (compare from the right in `dir="rtl"`).
- Header keyboard drag and header reordering still work (existing e2e).

---

### Task 1: `groupInsertIndex`

**Files:** Create `packages/datagrid/src/features/grouping/groupInsertIndex.ts`; Test `packages/datagrid/tests/unit/groupInsertIndex.test.ts`

**Interfaces:** Produces `groupInsertIndex(chips: Rect[], point: { x: number; y: number }, rtl?: boolean): number` with `Rect = { left; top; width; height }`.

- [ ] Tests: empty → 0; before first → 0; between → 1; after last → length; second line → counts first line; rtl mirrors.
- [ ] Run, watch fail; implement; run, pass.

### Task 2: Chips (colour, sortable, drag out, announcements) and header insert

**Files:** Modify `GroupPanel.tsx`, `HeaderDndContext.tsx` (`onMove` gets the drop rect), `DataGrid.tsx` (`onHeaderDrop` inserts at `groupInsertIndex`), `locales/en.ts`; Test `tests/components/RowGrouping.test.tsx`, `e2e/grouping.spec.ts`

- [ ] Component tests: a chip's label is a button named after the column with `aria-roledescription="row group"`, and the × still removes the group.
- [ ] e2e: chip background differs from the panel's (computed style); pointer drag reorders; keyboard (Space, ArrowLeft, Space) reorders; dragging a chip out removes it; a header dropped before the first chip becomes the first group.
- [ ] Implement; full DoD + `pnpm test:e2e:docker`.

### Task 3: Docs and changeset

- [ ] Row Grouping page: describe reordering, drag out, insert position, keyboard keys.
- [ ] `.changeset/group-panel-drag.md` (minor).

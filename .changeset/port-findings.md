---
'@gridwise/react': minor
---

- `density` on `DataGridThemeProvider` now works: it is the density each grid below it starts with. A grid's own `initialConfig`, a saved layout and the user's choice win over it. If you pass `density` today, your grids change to it.
- `@gridwise/react/headless` exports `isColumnFilterValue`, `isFilterEmpty`, `toDayKey` and `toText` as functions. They were exported as types only, so they couldn't be called.
- Fixed: Space on a focused column header also selected or deselected the row that was focused last.
- Fixed: the "select all" checkbox lost its mixed mark after a click when some rows can't be selected.

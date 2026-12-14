---
'@normanaranez/react-gridwise': minor
---

Two opt-in features; grids that don't use them look and behave as before.

- **Row drag.** `rowDrag` adds a grip to each row: drag it, or focus it (Shift+Tab from a cell) and use Space and the arrow keys, to move the row; while dragging, a label next to the pointer names the row and where it will land. The grid calls `onRowDrop({ row, rowId, targetRow, targetRowId, position })` and you update `data`, so it works the same for client, server and tree data. With tree data, dropping on the middle of a row moves the dragged row inside it (never into its own descendants). `canDropRow` refuses drops. Grips are disabled while sorted or grouped, and the grid scrolls when you drag near its edges.
- **Fill handle.** `fillHandle` puts a square on the corner of the selected cells: drag it down, up or across to copy their values (a block repeats its pattern), like a spreadsheet. `Mod+D` fills the selection down. Only editable cells change, values a column can't take are skipped, and a fill is one undo step that reaches `onCellsEdit` as one batch with `source: 'fill'`.
- `CellEditParams['source']` can now be `'fill'`: code that switches over every source with an exhaustive check needs a case for it.
- Bundle budgets rose to 125 kB (all features) and 45 kB (headless).
- New locale keys `rowDragHandle`, `rowDragStart`, `rowDragOver`, `rowDrop`, `rowDragCancel`, `cellsFilled`; new `classNames` slots `rowDragHandle`, `fillHandle`; new shortcut `fillDown` (`Mod+D`, only with `fillHandle`).

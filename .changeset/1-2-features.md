---
"@normanaranez/react-gridwise": minor
---

Three opt-in features; grids that don't use them look and behave as before.

- **Pagination.** `pagination` shows rows one page at a time with a pager under the grid (rows per page, "51–75 of 300", "Page 3 of 12", First / Previous / Next / Last). Works with client `data` and with `fetchPage`, which now receives `pageIndex` so offset-based APIs can jump to any page; return `totalCount` for the page count. Also `pageSizeOptions`, `onPaginationChange`, `ref.setPagination()` and `grid.pagination` in headless code. `pageSize` defaults to 25 with pagination. Not available with server grouping or `dataSource`.
- **Pinned rows.** `pinnedTopRows` and `pinnedBottomRows` keep rows in view while the rest scroll, for a "your row" highlight or a totals row. They use the column renderers and aren't sorted, filtered, paged, selected or exported.
- **Cell menu.** `cellContextMenu` opens a right-click menu on cells (also Shift+F10 or the context-menu key): Copy, Copy with headers, Filter by value, pin, autosize and export. Extend it with `getContextMenuItems` (`kind: 'cell'`).
- `fetchPage` and `fetchGroups` receive `pageIndex` in every mode (how many pages have loaded, for infinite scroll), including through the React Query adapter.
- New locale keys: `copy`, `copyWithHeaders`, `filterByValue`, `pagination`, `rowsPerPage`, `firstPage`, `previousPage`, `nextPage`, `lastPage`, `pageStatus`, `pageRange`. New `classNames` slots: `pager`, `pinnedRow`.

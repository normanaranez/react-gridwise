# @normanaranez/react-gridwise

## 4.16.2

### Patch Changes

- [#105](https://github.com/normanaranez/react-gridwise/pull/105) [`6b57ab2`](https://github.com/normanaranez/react-gridwise/commit/6b57ab233701887bcf1034345fc643ab1a449045) Thanks [@normanaranez](https://github.com/normanaranez)! - The filter row under the headers no longer loses a letter typed while a big grid is still applying the previous filter.

## 4.16.1

### Patch Changes

- [#103](https://github.com/normanaranez/react-gridwise/pull/103) [`441063c`](https://github.com/normanaranez/react-gridwise/commit/441063c8a9df4382d1637fdcc279cee9950679dd) Thanks [@normanaranez](https://github.com/normanaranez)! - The search box no longer loses a letter typed while a big grid is still applying the previous search. `aria-rowcount` now counts the rows left by a search or filter on client data, instead of all rows.

## 4.16.0

### Minor Changes

- [#99](https://github.com/normanaranez/react-gridwise/pull/99) [`cb26130`](https://github.com/normanaranez/react-gridwise/commit/cb26130c3f14cca5cf13840e08794b3b7a4a2dbd) Thanks [@normanaranez](https://github.com/normanaranez)! - - `density` on `DataGridThemeProvider` now works: it is the density each grid below it starts with. A grid's own `initialConfig`, a saved layout and the user's choice win over it. If you pass `density` today, your grids change to it.
  - `@gridwise/react/headless` exports `isColumnFilterValue`, `isFilterEmpty`, `toDayKey` and `toText` as functions. They were exported as types only, so they couldn't be called.
  - Fixed: Space on a focused column header also selected or deselected the row that was focused last.
  - Fixed: the "select all" checkbox lost its mixed mark after a click when some rows can't be selected.

### Patch Changes

- [#100](https://github.com/normanaranez/react-gridwise/pull/100) [`f3a0d6e`](https://github.com/normanaranez/react-gridwise/commit/f3a0d6e9d177c3e8b73f310c02a306bda02d40a2) Thanks [@normanaranez](https://github.com/normanaranez)! - Muted text in the default theme is easier to read on hovered and selected rows, in light and dark mode: it now meets WCAG AA (4.5:1) there. Comes with `@gridwise/core` 0.10.1.

## 4.15.0

### Minor Changes

- [#94](https://github.com/normanaranez/react-gridwise/pull/94) [`acb3011`](https://github.com/normanaranez/react-gridwise/commit/acb301118be507cd7e65b67fb6c3116e5133f5f6) Thanks [@normanaranez](https://github.com/normanaranez)! - Export options: `exportData` takes `columns` (in your order, hidden ones too), `csvDelimiter`, `csvDecimal` and `sheetName`, and `exportDefaults` sets options for every export, including the toolbar's and the cell menu's.
  
  Fixed:
  
  - On a server grid, exporting the selected rows after "select all" across pages now writes all of them, through `fetchAllForExport`. It wrote only the loaded ones. With row grouping or tree data it still writes the loaded ones.
  - That export leaves out rows `isRowSelectable` rejects.
  - Excel files show the time of dates that have one, instead of only the day. A `Date` made from a day in UTC, such as `new Date('2026-03-15')`, has a time in other time zones: use local midnight for plain days.

## 4.14.0

### Minor Changes

- [#92](https://github.com/normanaranez/react-gridwise/pull/92) [`3471b7b`](https://github.com/normanaranez/react-gridwise/commit/3471b7b54be20d68c8baae724c7420bb22cd37ca) Thanks [@normanaranez](https://github.com/normanaranez)! - `dateFilterPresets` chooses which presets date filters offer. Six are new: `yesterday`, `last30Days`, `lastMonth`, `thisQuarter`, `thisYear` and `lastYear`. Without it, users see the same three as before. On a server grid, offer only the presets the server knows. Also, chips and the floating filter row no longer show an old date after a preset was picked from the menu, and a date typed in the floating row now replaces a preset.

## 4.13.1

### Patch Changes

- [#90](https://github.com/normanaranez/react-gridwise/pull/90) [`2975dca`](https://github.com/normanaranez/react-gridwise/commit/2975dca4c4e89eb7c2e3cc69a750a09f483bd8c4) Thanks [@normanaranez](https://github.com/normanaranez)! - Chips for a filter with two conditions read correctly in Spanish ("u Hoy") and Arabic ("and" written together with the next word).

## 4.13.0

### Minor Changes

- [#88](https://github.com/normanaranez/react-gridwise/pull/88) [`007a9e8`](https://github.com/normanaranez/react-gridwise/commit/007a9e85852006eb04d0a526a73c205d48459c6a) Thanks [@normanaranez](https://github.com/normanaranez)! - `filterConditions={2}` lets users filter a text, number or date column by two conditions joined by "and" or "or", such as "greater than 30 and less than 50". Off by default. Filters keep the extra conditions in `join` and `more`; a server has to handle them before you turn this on for a server grid. The filter popup also stays inside the window when its content grows.

### Patch Changes

- [#87](https://github.com/normanaranez/react-gridwise/pull/87) [`0345aba`](https://github.com/normanaranez/react-gridwise/commit/0345abae3bd69b16ef0fe7cfbf83412d3c3b4c04) Thanks [@normanaranez](https://github.com/normanaranez)! - Filter editors keep a condition chosen before its value. "Greater than" used to jump back to "Equals" until a value was typed. Sections in the sidebar's Filters tab also stay open when you empty their value; they open when a filter arrives, and after that only you close them.

## 4.12.0

### Minor Changes

- [#85](https://github.com/normanaranez/react-gridwise/pull/85) [`efe2dce`](https://github.com/normanaranez/react-gridwise/commit/efe2dce9cd1649e937893aefe39e5f7c0d57b1b8) Thanks [@normanaranez](https://github.com/normanaranez)! - `showSelectionSummary` shows the average, count, minimum, maximum and sum of the selected cells below the grid, as in Excel. It is off by default.

## 4.11.0

### Minor Changes

- [#83](https://github.com/normanaranez/react-gridwise/pull/83) [`deec640`](https://github.com/normanaranez/react-gridwise/commit/deec64013079d0bbb9ab2ea2bbe0e45451e1ba25) Thanks [@normanaranez](https://github.com/normanaranez)! - Ready-made languages: import `de`, `fr`, `es`, `ja` or `ar` and pass it as `locale`. The screen-reader texts for dragging columns, which were always English, are now locale strings too.
  
  The pin menu in the columns sidebar has a maximum width, so long texts no longer squeeze out the column names.

## 4.10.0

### Minor Changes

- [#81](https://github.com/normanaranez/react-gridwise/pull/81) [`3b49bd0`](https://github.com/normanaranez/react-gridwise/commit/3b49bd081604fa548491ef0db88e145beb4aef1a) Thanks [@normanaranez](https://github.com/normanaranez)! - `fillHandle="series"` continues a series of numbers or dates when the fill handle is dragged: `2, 3` gives `4, 5`. `fillHandle` on its own still copies.

## 4.9.0

### Minor Changes

- [#79](https://github.com/normanaranez/react-gridwise/pull/79) [`c1c9377`](https://github.com/normanaranez/react-gridwise/commit/c1c93774047d01cd9e0274b6e0115fa174508937) Thanks [@normanaranez](https://github.com/normanaranez)! - - Searches ignore accents: "jose" finds "José" in the quick search, in set filters and in the column list. Column text filters still tell accents apart.
  - `min` and `max` aggregations find the earliest and latest date, from `Date` values and ISO date strings.
  - Fixed: copied and exported dates could be a day early in time zones east of UTC. In CSV, a date without a time is now written as `2026-03-15`.
  - Fixed: copying cells uses `meta.exportValue` when a column has one, as the docs say.
  - Fixed: an invalid date is copied and exported as a blank, and no longer makes the export fail.

## 4.8.0

### Minor Changes

- [#77](https://github.com/normanaranez/react-gridwise/pull/77) [`1c0eccf`](https://github.com/normanaranez/react-gridwise/commit/1c0eccf83c9d532d1d91cb64f44e97830fee05cb) Thanks [@normanaranez](https://github.com/normanaranez)! - Users can rename columns with `columnRenaming`: **Rename column** in the header menu, or `F2` on a header. The new title is saved with the layout (`config.columnLabels`) and used in menus, filters and exports, and the column's id doesn't change. Lock a column with `meta: { renamable: false }`, or rename from code with `grid.actions.renameColumn`.

### Patch Changes

- [#76](https://github.com/normanaranez/react-gridwise/pull/76) [`1e4fb36`](https://github.com/normanaranez/react-gridwise/commit/1e4fb366d2f1ba280b726cf8ec1dd307e7d560aa) Thanks [@normanaranez](https://github.com/normanaranez)! - Bug fixes:
  
  - A layout change made less than 300 ms before the grid goes away is now saved. It used to be lost.
  - With a nested grid whose row ids match the outer grid's, keyboard focus and row drops stay in the outer grid.
  - Dropping a header on the group panel is announced as "on the group-by panel", not with the panel's internal id.
  - A detail panel's row number, as screen readers announce it, matches its row with pinned rows and on later pages.
  - Turning `rowDrag` off while a row is lifted with the keyboard no longer leaves the keys blocked.

## 4.7.2

### Patch Changes

- [#74](https://github.com/normanaranez/react-gridwise/pull/74) [`2294671`](https://github.com/normanaranez/react-gridwise/commit/22946715c8439b487ebdbdde3cb2ecc3822709cf) Thanks [@normanaranez](https://github.com/normanaranez)! - The framework-independent logic now comes from `@gridwise/core`, a new dependency. The public API and behaviour are unchanged.
  
  Development warnings no longer appear in production browser builds.

## 4.7.1

### Patch Changes

- [#70](https://github.com/normanaranez/react-gridwise/pull/70) [`e57b2a9`](https://github.com/normanaranez/react-gridwise/commit/e57b2a9c29baaacce33524c4b828ce6b925d1f27) Thanks [@normanaranez](https://github.com/normanaranez)! - `fitColumns` no longer shows a horizontal scrollbar on high-DPI displays. At 150% scale (for example 4K on Windows) the grid's inner width is a fraction of a pixel, which `clientWidth` rounds, sometimes up, so the fitted columns were up to a pixel too wide. The fit now measures the true width.

## 4.7.0

### Minor Changes

- [#68](https://github.com/normanaranez/react-gridwise/pull/68) [`d78d309`](https://github.com/normanaranez/react-gridwise/commit/d78d309f25cd918e956245f586c75f4efa118816) Thanks [@normanaranez](https://github.com/normanaranez)! - New `width` prop, next to `height`: a number in pixels or any CSS length. It defaults to `'100%'`, so the grid fills its container even inside a flex row, where it used to shrink to its content (pass `width="auto"` for the old behaviour there). The grid's border now counts inside its size (`box-sizing: border-box`), so in an app without a CSS reset `height={480}` makes a grid exactly 480px tall (it was 482px) and `width="100%"` never overflows its container.

## 4.6.2

### Patch Changes

- [#66](https://github.com/normanaranez/react-gridwise/pull/66) [`133280f`](https://github.com/normanaranez/react-gridwise/commit/133280fce07b54f0cb5aa619303747cf4aa094cd) Thanks [@normanaranez](https://github.com/normanaranez)! - `fitColumns` grids no longer blink when their rows and columns both only just overflow. The grid now always keeps room for its vertical scrollbar while `fitColumns` is on, so the fitted widths don't change as the scrollbar comes and goes (each scrollbar used to make the other appear and disappear, refitting the columns every frame). If you added `scrollbar-gutter: stable` to the grid yourself as a workaround, you can remove it.

## 4.6.1

### Patch Changes

- [#64](https://github.com/normanaranez/react-gridwise/pull/64) [`b04132d`](https://github.com/normanaranez/react-gridwise/commit/b04132d22400c3d2bedf44268496bc9fd1fccb5e) Thanks [@normanaranez](https://github.com/normanaranez)! - The sidebar's button strip and its panel's close button now use the header's text colour, so they stay readable when a theme makes the header dark (they were nearly invisible before).

## 4.6.0

### Minor Changes

- [#61](https://github.com/normanaranez/react-gridwise/pull/61) [`c75279f`](https://github.com/normanaranez/react-gridwise/commit/c75279f65e4a1ee0b5c23168e7716598a4cca0d6) Thanks [@normanaranez](https://github.com/normanaranez)! - Build your own controls outside the grid. New ref methods: `setSearch(text)`, `openSidebar(tab?)`, `closeSidebar()`, `openShortcuts()`, and `views` (list, apply, save, rename, delete and set default saved views). `sidebar.buttons: false` hides the sidebar's button strip so its panels open only from your controls. See the new External Controls page.
  
  `toolbarControls.sidebarToggle` is deprecated and no longer adds a toolbar button: the sidebar has its own button strip, and Ctrl/⌘+B still toggles it. It will be removed in the next major version.

## 4.5.0

### Minor Changes

- [#59](https://github.com/normanaranez/react-gridwise/pull/59) [`21d9f11`](https://github.com/normanaranez/react-gridwise/commit/21d9f1120cc4832fb1e376c55bd0e5e37a25ab20) Thanks [@normanaranez](https://github.com/normanaranez)! - Size columns to fit the grid's width. Turn on `fitColumns` to fit on first render and again whenever the grid's width changes or a column is shown or hidden, or fit once with the header menu's new "Size columns to fit" item or `ref.sizeColumnsToFit()`. Columns keep their proportions and never pass their `minSize`/`maxSize`; `meta.fit: false` keeps a column at its own width.

## 4.4.0

### Minor Changes

- [#57](https://github.com/normanaranez/react-gridwise/pull/57) [`f52d67e`](https://github.com/normanaranez/react-gridwise/commit/f52d67e4d2c51bcb1f08a111fdb0cb0bdb0a7f6e) Thanks [@normanaranez](https://github.com/normanaranez)! - Columns can set background colours: `meta.headerBgColor` for the header, and `meta.cellBgColor` for the cells, either one colour or a function of the value and row (for colour scales or flagging values). Row hover, selection and ranges still show over coloured cells. See the new Column Colors page.

### Patch Changes

- [#57](https://github.com/normanaranez/react-gridwise/pull/57) [`f52d67e`](https://github.com/normanaranez/react-gridwise/commit/f52d67e4d2c51bcb1f08a111fdb0cb0bdb0a7f6e) Thanks [@normanaranez](https://github.com/normanaranez)! - Hovered and selected rows are highlighted again: the highlight was painted behind the cells, so it never showed.

## 4.3.1

### Patch Changes

- [#55](https://github.com/normanaranez/react-gridwise/pull/55) [`c7804c9`](https://github.com/normanaranez/react-gridwise/commit/c7804c9d7bbec3c6fd4f9babbd8cf9e1ba28e503) Thanks [@normanaranez](https://github.com/normanaranez)! - Menus and popovers now take focus as soon as they open, so pressing Escape (or any key) straight after a right-click or Shift+F10 reaches the menu instead of the cell behind it.

## 4.3.0

### Minor Changes

- [#52](https://github.com/normanaranez/react-gridwise/pull/52) [`7e76b9b`](https://github.com/normanaranez/react-gridwise/commit/7e76b9bda540a4458f786676f27605bd1748f2b0) Thanks [@normanaranez](https://github.com/normanaranez)! - The saved views panel (sidebar tab and toolbar popover) is tidier and matches the rest of the grid: compact rows with a check on the current view, small Default and Built-in tags, and a dot when the current view has unsaved changes. Rename, duplicate, default (a star) and delete are small icon buttons that appear on hover or focus (always on touch screens). Renaming happens in place (Enter saves, Escape cancels), deleting takes a second click, and unsaved changes show a Save button.

### Patch Changes

- [#52](https://github.com/normanaranez/react-gridwise/pull/52) [`7e76b9b`](https://github.com/normanaranez/react-gridwise/commit/7e76b9bda540a4458f786676f27605bd1748f2b0) Thanks [@normanaranez](https://github.com/normanaranez)! - With grouped column headers, a column outside any group (and the select-all checkbox) now spans every header row with its label centred, instead of sitting on the bottom row under an empty cell. The whole tall cell can be clicked to sort and dragged.

## 4.2.0

### Minor Changes

- [#50](https://github.com/normanaranez/react-gridwise/pull/50) [`c87a63e`](https://github.com/normanaranez/react-gridwise/commit/c87a63e2192f305d0d3d67d9de557a626e116f23) Thanks [@normanaranez](https://github.com/normanaranez)! - The group panel works like AG Grid's row group panel: drag a chip (or use Space and the arrow keys) to reorder the groups, drag a chip out of the panel to remove its group, and a header dropped on the panel lands where you drop it among the chips. Chips are now tinted so they stand out from the panel in every theme. New `groupChip…` locale strings cover the screen-reader announcements.

## 4.1.0

### Minor Changes

- [#48](https://github.com/normanaranez/react-gridwise/pull/48) [`a54d184`](https://github.com/normanaranez/react-gridwise/commit/a54d18445728c2aedbf41091bed79140dfde366e) Thanks [@normanaranez](https://github.com/normanaranez)! - New `groupPanelSize` (`'small'`, `'medium'` or `'large'`) and `groupPanelHeight` props size the group panel's chips and set its minimum height. The panel also starts with a group icon now. The defaults keep the current size.

## 4.0.1

### Patch Changes

- [#46](https://github.com/normanaranez/react-gridwise/pull/46) [`0b7de4b`](https://github.com/normanaranez/react-gridwise/commit/0b7de4be530f043868d6cc84a619b9c707480f5d) Thanks [@normanaranez](https://github.com/normanaranez)! - The README (shown on the npm page) now opens with animated demos: the live 10,000-row grid and a short tour of sorting, search and the sidebar's Columns, Filters and Views panels. The comparison and styled-grid screenshots show the 4.0 sidebar. No code changes.

## 4.0.0

### Major Changes

- [#44](https://github.com/normanaranez/react-gridwise/pull/44) [`6886c58`](https://github.com/normanaranez/react-gridwise/commit/6886c588db8a028b913930593274702cbb398c6a) Thanks [@normanaranez](https://github.com/normanaranez)! - **The sidebar works like AG Grid's side bar.** A strip of buttons, one per panel (Columns, Filters, Views), sits on the grid's edge. Click a button to open its panel, click it again to close it, or click another to switch. The open panel has a header with its name and a close button, and sits on a raised surface with a shadow. <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>B</kbd> and the toolbar toggle open the last panel chosen.
  
  **Breaking:** every grid with the sidebar enabled (the default) now shows the button strip, even while the sidebar is closed. Turn the sidebar off with `sidebar={{ enabled: false }}` to hide it. A single panel now gets its button too (3.0 hid the tab strip with one tab). `classNames.sidebar` now styles the strip and panel together and is rendered while closed (a `div`, no longer an `aside`). No props, config fields, locale keys or shortcuts changed. See [Columns Sidebar](https://normanaranez.github.io/react-gridwise/features/sidebar).
  
  Bundle budgets rose to 126 kB (all features).

## 3.0.0

### Major Changes

- [#42](https://github.com/normanaranez/react-gridwise/pull/42) [`a1e1484`](https://github.com/normanaranez/react-gridwise/commit/a1e148414e69bee78e837f03b23917174801672a) Thanks [@normanaranez](https://github.com/normanaranez)! - The sidebar's tabs can be turned on one by one with `sidebar.columns`, `sidebar.filters` and `sidebar.views`.
  
  **Breaking:** only the **Columns** tab is on by default, and with a single tab the sidebar shows its panel without a tab strip. To get the 2.x sidebar back:
  
  ```tsx
  <DataGrid sidebar={{ filters: true, views: true }} />
  ```
  
  If you pass `sidebar.tabs`, the tabs you list stay on. With every tab off there is no sidebar and no toggle. See [Columns Sidebar](https://normanaranez.github.io/react-gridwise/features/sidebar).

## 2.0.0

### Major Changes

- [#40](https://github.com/normanaranez/react-gridwise/pull/40) [`e7cb797`](https://github.com/normanaranez/react-gridwise/commit/e7cb797e14fab1cbcc5ff23a0a68ee3a790f8167) Thanks [@normanaranez](https://github.com/normanaranez)! - New `toolbarControls` prop chooses which built-in toolbar controls show: `search`, `undoRedo`, `density`, `export`, `shortcuts` and `sidebarToggle`.
  
  **Breaking:** the toolbar now shows only the search box by default. To get the 1.x toolbar back, pass:
  
  ```tsx
  <DataGrid toolbarControls={{ undoRedo: true, density: true, export: true, shortcuts: true, sidebarToggle: true }} />
  ```
  
  Keyboard shortcuts keep working whether or not their button shows. See [Toolbar](https://normanaranez.github.io/react-gridwise/features/toolbar).

## 1.3.1

### Patch Changes

- [#37](https://github.com/normanaranez/react-gridwise/pull/37) [`e597aed`](https://github.com/normanaranez/react-gridwise/commit/e597aeddbacfdd9483c0c424ed8a2a3e8d1f352f) Thanks [@normanaranez](https://github.com/normanaranez)! - **GridWise moved to `@gridwise/react`.** This is the same code as 1.3.0, published under the new `@gridwise` npm organization so Vue and Svelte versions can join it later. To switch, run `npm uninstall @normanaranez/react-gridwise && npm install @gridwise/react` and replace `@normanaranez/react-gridwise` with `@gridwise/react` in your imports (including `/headless`, `/react-query` and `/styles.css`). The old package stays at 1.3.0 and gets no more releases.

## 1.3.0

### Minor Changes

- [#35](https://github.com/normanaranez/react-gridwise/pull/35) [`0e1d406`](https://github.com/normanaranez/react-gridwise/commit/0e1d406799328997b456a07ef8e2e3488706e50d) Thanks [@normanaranez](https://github.com/normanaranez)! - Two opt-in features; grids that don't use them look and behave as before.
  
  - **Row drag.** `rowDrag` adds a grip to each row: drag it, or focus it (Shift+Tab from a cell) and use Space and the arrow keys, to move the row; while dragging, a label next to the pointer names the row and where it will land. The grid calls `onRowDrop({ row, rowId, targetRow, targetRowId, position })` and you update `data`, so it works the same for client, server and tree data. With tree data, dropping on the middle of a row moves the dragged row inside it (never into its own descendants). `canDropRow` refuses drops. Grips are disabled while sorted or grouped, and the grid scrolls when you drag near its edges.
  - **Fill handle.** `fillHandle` puts a square on the corner of the selected cells: drag it down, up or across to copy their values (a block repeats its pattern), like a spreadsheet. `Mod+D` fills the selection down. Only editable cells change, values a column can't take are skipped, and a fill is one undo step that reaches `onCellsEdit` as one batch with `source: 'fill'`.
  - `CellEditParams['source']` can now be `'fill'`: code that switches over every source with an exhaustive check needs a case for it.
  - Bundle budgets rose to 125 kB (all features) and 45 kB (headless).
  - New locale keys `rowDragHandle`, `rowDragStart`, `rowDragOver`, `rowDrop`, `rowDragCancel`, `cellsFilled`; new `classNames` slots `rowDragHandle`, `fillHandle`; new shortcut `fillDown` (`Mod+D`, only with `fillHandle`).

## 1.2.0

### Minor Changes

- [#33](https://github.com/normanaranez/react-gridwise/pull/33) [`b3c8a3b`](https://github.com/normanaranez/react-gridwise/commit/b3c8a3b96040ee8aad59bd904e43b8d96a3fc297) Thanks [@normanaranez](https://github.com/normanaranez)! - Three opt-in features; grids that don't use them look and behave as before.
  
  - **Pagination.** `pagination` shows rows one page at a time with a pager under the grid (rows per page, "51–75 of 300", "Page 3 of 12", First / Previous / Next / Last). Works with client `data` and with `fetchPage`, which now receives `pageIndex` so offset-based APIs can jump to any page; return `totalCount` for the page count. Also `pageSizeOptions`, `onPaginationChange`, `ref.setPagination()` and `grid.pagination` in headless code. `pageSize` defaults to 25 with pagination. Not available with server grouping or `dataSource`.
  - **Pinned rows.** `pinnedTopRows` and `pinnedBottomRows` keep rows in view while the rest scroll, for a "your row" highlight or a totals row. They use the column renderers and aren't sorted, filtered, paged, selected or exported.
  - **Cell menu.** `cellContextMenu` opens a right-click menu on cells (also Shift+F10 or the context-menu key): Copy, Copy with headers, Filter by value, pin, autosize and export. Extend it with `getContextMenuItems` (`kind: 'cell'`).
  - `fetchPage` and `fetchGroups` receive `pageIndex` in every mode (how many pages have loaded, for infinite scroll), including through the React Query adapter.
  - New locale keys: `copy`, `copyWithHeaders`, `filterByValue`, `pagination`, `rowsPerPage`, `firstPage`, `previousPage`, `nextPage`, `lastPage`, `pageStatus`, `pageRange`. New `classNames` slots: `pager`, `pinnedRow`.

## 1.1.1

### Patch Changes

- [#31](https://github.com/normanaranez/react-gridwise/pull/31) [`0eec7ac`](https://github.com/normanaranez/react-gridwise/commit/0eec7ac29d8d49684dec114f0e5be1ccb8dae0da) Thanks [@normanaranez](https://github.com/normanaranez)! - - A server that keeps returning an empty page with the same `nextCursor` now stops paging with an error and **Retry** in every mode. Cursors are compared by value, so an object cursor rebuilt on every response (`{ page: 1 }`) is caught too; before, it was requested forever. Plain infinite scroll (`fetchPage` without grouping) had no such check at all and now has one.
  - Calling `row.toggleExpanded()` on a server grouping "load more" row no longer rewrites "Expand all" in the expanded state.

## 1.1.0

### Minor Changes

- [#28](https://github.com/normanaranez/react-gridwise/pull/28) [`983a030`](https://github.com/normanaranez/react-gridwise/commit/983a03054672578458a36572c9d02ecee1043f5a) Thanks [@normanaranez](https://github.com/normanaranez)! - - New locale key `serverCursorStuck`: the message shown when the server keeps returning an empty page with the same `nextCursor`. It replaces the English text that showed under the translated error heading, so you can translate it like every other string.
  - In headless code, TanStack's own `row.toggleExpanded()` and `row.getToggleExpandedHandler()` now open and close server groups after "Expand all": a last-level group opens and loads its rows, and a group that "Expand all" opened can be closed.

## 1.0.0

### Major Changes

- [#26](https://github.com/normanaranez/react-gridwise/pull/26) [`d391884`](https://github.com/normanaranez/react-gridwise/commit/d39188442a51da70fe01c61fa065aa92547fc461) Thanks [@normanaranez](https://github.com/normanaranez)! - **1.0: the API is stable.** From here on only a major release breaks anything. See "Versioning & Upgrading" in the docs for the full guide.
  
  Removed (all deprecated in 0.6, or in 0.5 for the helpers):
  
  - Number filter ops `eq` `ne` `lt` `lte` `gt` `gte`: use `equals` `notEquals` `lessThan` `lessThanOrEqual` `greaterThan` `greaterThanOrEqual`. Saved configs (storage, views, imports) are still upgraded automatically; only filters built in code change.
  - Props `threshold`, `enableCellSelection`, `onColumnMove`, `onColumnResize`, `onColumnPin`, `expandMode`, `onDetailToggle`: use `loadMoreThreshold`, `cellSelection`, `onColumnOrderChange`, `onColumnSizingChange`, `onColumnPinningChange`, `detailExpandMode`, `onDetailExpandedChange`.
  - `classNames.filterRow`: use `classNames.filterCell`.
  - `ref.selectAll(true)`: use `ref.selectAll({ acrossPages: true })`.
  - Internal helpers exported by accident (`gridFeatures`, `resolveTheme`, `themeToCssVars`, `tokenVar`, `LocaleProvider`, `useLocale`, `sanitizeConfig`, and the column, config, view, tree and virtualizer helpers in `headless`).
  
  Fixes:
  
  - Server grouping: under "Expand all", opening one group no longer stops groups that load later from opening; an empty page whose `nextCursor` doesn't move shows the error state instead of requesting forever.
  - Configs your app saved from `onConfigChange` before 0.6 and passes back as `initialConfig` or `ref.setConfig` are upgraded too, so their number filters keep working. A nested server level whose empty first page has a stuck cursor shows its error instead of requesting forever.
  - Saved views aren't "modified" just because columns were added after they were saved.
  - A redo that fails after a newer edit no longer comes back.

## 0.6.0

### Minor Changes

- [#24](https://github.com/normanaranez/react-gridwise/pull/24) [`1dbe0d3`](https://github.com/normanaranez/react-gridwise/commit/1dbe0d32d12da49cc44cad466f9e62fd43ec7a6d) Thanks [@normanaranez](https://github.com/normanaranez)! - Settle the names 1.0 will freeze. Every old name keeps working, marked `@deprecated`, until 1.0. See the new "Versioning & Upgrading" docs page for the full table.
  
  - Number filter ops are spelled out: `equals`, `notEquals`, `lessThan`, `lessThanOrEqual`, `greaterThan`, `greaterThanOrEqual` (were `eq` … `gte`). Number and date filters gain `notBlank`, and date filters gain `blank`. **Servers that read filter ops now receive the long names** once a filter is edited or a stored config is upgraded; accept both until 1.0.
  - Stored configs are upgraded automatically: `GridConfig.schemaVersion` is now `2`.
  - Renamed props: `onColumnOrderChange` (was `onColumnMove`), `onColumnSizingChange` (`onColumnResize`), `onColumnPinningChange` (`onColumnPin`), `cellSelection` (`enableCellSelection`), `detailExpandMode` (`expandMode`), `onDetailExpandedChange` (`onDetailToggle`), `loadMoreThreshold` (`threshold`), and the `classNames.filterCell` slot (`filterRow`).
  - `ref.selectAll({ acrossPages: true })` replaces `ref.selectAll(true)`.
  - `ref.expandAll()` and `ref.collapseAll()` now open and close row groups too.
  - `getFilterOptions(columnId, { signal, columnFilters, globalFilter })`: the request aborts when the filter closes, and gets the other columns' filters.
  - Types: `GridConfig` from the grid always has `globalFilter`, `grouping`, `sidebarOpen` and `density`; configs you pass in use the new `GridConfigInput`. **Type break:** `FilterItem.value` is now a filter value object (`{ kind, op, value }`), so code passing a bare string or `unknown` (`{ id, value: 'abc' }`, `setColumnFilter(id, x as unknown)`) no longer compiles; a bare string never filtered anything. `UseDataGridOptions` drops props only `<DataGrid>` reads. `defaultHotkeys` and `aggregations` are read-only.
  
  Fixes:
  
  - Server grouping: `aria-rowcount` counts the rows on screen; turning grouping off cancels its requests; a malformed `fetchGroups`/`fetchPage` result shows the error state with Retry instead of crashing; an empty first page with a `nextCursor` keeps paging; group lists page `loadMoreThreshold` rows ahead; export follows group order; a group's checkbox respects `isRowSelectable` in closed groups; after "Expand all", last-level groups report themselves closed and open with one click. The sidebar's empty Row groups section no longer says to drag a header there; its text is the new locale key `rowGroupsEmpty`.
  - Editing: row mode marks every invalid cell (not just the first) and no longer validates cells you didn't change; the row is `aria-busy` while it saves; double-click on a checkbox column with a custom cell toggles it; `ref.startEditing` while another editor is open keeps the grid's focus on the new cell; undo skips steps whose rows are gone; a partly failed undo retries only the failed cells; a resize just after an edit no longer merges into an older resize step; saving no longer rebuilds the row model just to change a cell's status.
  - `ref.canUndo()` / `ref.canRedo()` are current right after `ref.undo()`; a config saved by a newer release logs a development warning.

## 0.5.0

### Minor Changes

- [#22](https://github.com/normanaranez/react-gridwise/pull/22) [`dd3b4f8`](https://github.com/normanaranez/react-gridwise/commit/dd3b4f864693908d272214db51c2c0a8f0e0bdfd) Thanks [@normanaranez](https://github.com/normanaranez)! - Getting the API ready for 1.0.
  
  - `fetchPage` (and `useGridInfiniteQuery`'s `fetchPage`) now accepts a function written for a typed cursor, such as `FetchPage<Row, number>`.
  - Saved configs carry the grid's own `schemaVersion`, separate from your `version` (`configVersion`). When a GridWise update changes the stored format, old configs upgrade automatically and your `migrate` only ever handles your own changes. Configs without it are read as version 1, so nothing to do. The library upgrades old formats before your `migrate` runs, also for imported configs and saved views.
  - Headless: `grid.history` (`undo`, `redo`, `canUndo`, `canRedo`) is the same undo timeline the built-in grid uses, covering cell edits and layout changes. The ref gains `canUndo()` and `canRedo()`.
  - `classNames.menu` now styles the grid's menus (it was ignored before).
  - Every type on the grid instance is exported: `GridConfigApi`, `UpdateOptions`, `RowSelectionApi`, `TreeState`, `ServerGroupsApi`, `ServerNode`, `ViewsApi`, `ColumnInfo`, `ColumnNode`, `InfiniteStatus`, `DataQuery`, `MigrateFn`, `GridHistory` and `ShortcutLabel`.
  
  Master-detail fixes:
  
  - A detail panel stays open when a server refresh fails or a server sort moves its row out of the loaded pages.
  - Double-clicking inside a panel no longer calls `onRowDoubleClick`.
  - In row edit mode, moving focus into the row's detail panel saves the row edit.
  
  Breaking changes (small, called out for the 0.x line):
  
  - `grid.configApi` (headless) no longer has `undo`, `redo`, `canUndo` and `canRedo`, which only covered layout changes. Use `grid.history`, which also covers edits. Its internal `peekUndoSeq`, `peekRedoSeq` and `clearRedo` are gone too, and `grid.serverGroups.tree` is no longer part of the public type.
  - Configs from `onConfigChange`, `getConfig()` and `exportConfig()` now include `schemaVersion: 1`. Update snapshot or deep-equal tests that compare them.
  - `DataGridRef` has two new methods, `canUndo` and `canRedo`; hand-written ref mocks need them.
  - The unused `sortOrder` locale string is removed.
  - `locale.shortcutLabels` only accepts known shortcut names, so a misspelt key is now a type error.
  
  Deprecated, removed in 1.0: helpers that were exported but never documented. From the main entry: `gridFeatures`, `resolveTheme`, `themeToCssVars`, `tokenVar`, `LocaleProvider`, `useLocale`, `sanitizeConfig`. From `/headless`: the column-tree helpers (`buildColumnTree`, `moveColumn`, `pinColumn`, …), the tree-data helpers (`buildTree`, `filterTree`, …), `useGridConfig`, `useViews`, `useInfiniteRows`, `useGridVirtualizer`, `createDefaultConfig`, `sanitizeConfig`, `migrateConfig`, `writeClipboard`, `buildExportHeaderRows`, `getExportValue` and `formatValue`. Your editor shows them struck through; tell us in an issue if you rely on one.

## 0.4.0

### Minor Changes

- [#20](https://github.com/normanaranez/react-gridwise/pull/20) [`12c2503`](https://github.com/normanaranez/react-gridwise/commit/12c25036d3b00613eb78a388736b193247d6765b) Thanks [@normanaranez](https://github.com/normanaranez)! - Master-detail rows are ready. Pass `renderDetail` to expand any row into a panel that holds whatever you like: a summary, a form, a chart or a nested `<DataGrid>`.
  
  - `hasDetail(row)` picks which rows can expand; the others get no arrow.
  - `expandMode="single"` keeps one panel open at a time; `detailHeight` fixes the panel height (it sizes to its content by default).
  - `onDetailToggle(row, expanded)` tells you when a panel opens or closes, for example to start loading its data.
  - `ref.setDetailExpanded(rowId, expanded)` opens or closes a panel from code, and `ref.expandAll()` / `ref.collapseAll()` now cover detail panels too.
  - Keyboard: `Alt+Enter` opens and closes the focused row's panel, Tab moves into it, and Escape returns to the row. Keys inside a panel belong to the panel, so a form or a nested grid keeps its own keys.
  - Screen readers hear each panel as a region named "Details for row N", with the same row number they announce for the row.
  
  Changes to existing behaviour:
  
  - `aria-expanded` for a detail panel is now on the row's expand button instead of the row, because ARIA allows it on rows only in a treegrid. Tree data and grouped rows keep it on the row.
  - The expand arrow is no longer a separate Tab stop (`tabIndex={-1}`); use `Alt+Enter` from any cell in the row.
  - Keys pressed inside a detail panel keep their default action (Space on a button, arrows in a nested grid); the grid's shortcuts ignore them.
  - New locale keys: `detailColumn` (the hidden header of the expand column) and `detailPanel(rowNumber)` (the panel's accessible name). Custom locales that spread `en` need no change.

## 0.3.0

### Minor Changes

- [#18](https://github.com/normanaranez/react-gridwise/pull/18) [`624fb9d`](https://github.com/normanaranez/react-gridwise/commit/624fb9df6417ca2f0052cc940a5efd22e8325721) Thanks [@normanaranez](https://github.com/normanaranez)! - Cell editing. Mark a column `meta: { editable: true }` and pass `onCellEdit` to save:
  
  - Built-in editors for text, numbers (with locale formats), dates, selects (`editorOptions`) and checkboxes, plus your own component through `meta.editor`.
  - Start editing with Enter, F2, a double-click or by typing. Enter saves and moves down, Tab saves and edits the next cell, Escape cancels.
  - `meta.validate` blocks invalid values, and `meta.valueParser` turns typed or pasted text into your value.
  - Async saves: return a Promise from `onCellEdit`. The cell shows a saving state, and a rejected save shows its error on the cell.
  - Spreadsheet extras: paste a block from Excel or Google Sheets (Mod+V), clear a range with Delete, and undo or redo edits with Mod+Z / Mod+Shift+Z, on the same timeline as layout changes. A new `onCellsEdit` prop gets pastes, clears and undos as one batch.
  - `editMode="row"` edits a whole row and saves it in one go.
  - `ref.startEditing(rowId, columnId)` and `ref.stopEditing()`, a `clearCells` hotkey (Delete), the `editor` `classNames` slot, and new locale strings (`editCell`, `editSaving`, `editSaveFailed`, `editInvalid`, `pasteSkipped`, `cellsCleared`).
  
  Heads-up for custom editors: `CellEditorProps.onCommit` now takes an optional `move` (`'down'`, `'next'`, …) to say where focus goes next, and editors also get `ariaLabel` (put it on your input) and `initialText`. Existing editors that call `onCommit()` keep working. The bundle budgets rose to 118 kB (all features) and 43 kB (headless) to make room for editing.

## 0.2.5

### Patch Changes

- [#16](https://github.com/normanaranez/react-gridwise/pull/16) [`3e991d7`](https://github.com/normanaranez/react-gridwise/commit/3e991d7ec73662bdef76529e57e582fbc4ceff3f) Thanks [@normanaranez](https://github.com/normanaranez)! - The README (shown on the npm page) has new screenshots in the GridWise colours and a feature comparison with the free tiers of AG Grid, MUI X and TanStack Table. No code changes.

## 0.2.4

### Patch Changes

- [#13](https://github.com/normanaranez/react-gridwise/pull/13) [`57ca94c`](https://github.com/normanaranez/react-gridwise/commit/57ca94c45b01623d893cabf6c5306dfc36fdb919) Thanks [@normanaranez](https://github.com/normanaranez)! - The README (shown on the npm page) now lists install commands for npm, pnpm, yarn and bun. The docs site has a new design in the GridWise brand colours, with a new home page. No code changes.

## 0.2.3

### Patch Changes

- [#11](https://github.com/normanaranez/react-gridwise/pull/11) [`38c239a`](https://github.com/normanaranez/react-gridwise/commit/38c239a5ea5574b24d80936831aada127a3d90c6) Thanks [@normanaranez](https://github.com/normanaranez)! - The README (shown on the npm page) now has a Buy Me a Coffee QR code in "Support this project". No code changes.

## 0.2.2

### Patch Changes

- [#9](https://github.com/normanaranez/react-gridwise/pull/9) [`578d575`](https://github.com/normanaranez/react-gridwise/commit/578d575ced22d950a51ec05d2bf088720546aff5) Thanks [@normanaranez](https://github.com/normanaranez)! - Added funding links (GitHub Sponsors and Buy Me a Coffee), so `npm fund` and the npm page show how to support GridWise. No code changes.

## 0.2.1

### Patch Changes

- [#7](https://github.com/normanaranez/react-gridwise/pull/7) [`569d564`](https://github.com/normanaranez/react-gridwise/commit/569d5642988a414eb2fef1d657907bf8380d6733) Thanks [@normanaranez](https://github.com/normanaranez)! - The README (shown on the npm page) now has the GridWise logo. No code changes.

## 0.2.0

### Minor Changes

- [#3](https://github.com/normanaranez/react-datagrid/pull/3) [`299f1d0`](https://github.com/normanaranez/react-datagrid/commit/299f1d00ffc3a95a187a2a322f5976e3edff851e) Thanks [@normanaranez](https://github.com/normanaranez)! - Row grouping & aggregation:
  
  - Group by one or more columns from the group bar, a header menu, or the new **Row groups** section of the columns sidebar.
  - Group rows show `meta.aggregation` (sum, avg, min, max, count or a function) and a row count; blank values share a "(Blank)" group.
  - `groupDefaultExpanded` opens the first N levels (`-1` = all) once per group, so collapsed groups stay collapsed.
  - Tri-state group checkboxes select every row in a group; clicking a group row selects its rows.
  - `role="treegrid"` with `aria-level`; `→`/`←` expand and collapse groups, `Enter` toggles, `←` on a row moves to its group.
  - Server-side grouping: new `fetchGroups` prop loads one level of groups at a time (paged, with server `aggregates`), and `fetchPage` now receives `groupKeys` for the rows of an opened group. At most 6 requests in flight; query changes cancel stale ones. Footer totals combine top-level aggregates (weighted average).
  - Exports include the rows inside collapsed groups.
  - Expanded rows no longer collapse when the data changes.

## 0.1.2

### Patch Changes

- [`59ac2c1`](https://github.com/normanaranez/react-datagrid/commit/59ac2c1ec6a7d57810e4c1d932e4a384ec95e46f) Thanks [@normanaranez](https://github.com/normanaranez)! - Trim the npm keywords to 14 focused terms. The README describes the full feature list.

## 0.1.1

### Patch Changes

- [`4d24113`](https://github.com/normanaranez/react-datagrid/commit/4d2411370ac3d31e5321b691ef3514c5426ef501) Thanks [@normanaranez](https://github.com/normanaranez)! - - Tree data: the footer counted visible rows against data rows ("19 of 11 rows"); it now counts the filtered tree against the whole tree.
  - README: link to the documentation site, screenshots of the live demo and styled grids, and links that work on npm.
  - Package keywords for npm search.

## 0.1.0

_2026-12-10_

First release: a React data grid built on TanStack Table, TanStack Virtual and Tailwind CSS.

### Data

- Client-side `data`, server-side infinite loading with `fetchPage` (cursor or offset), or an external loader through `dataSource`. A React Query adapter ships at `@normanaranez/react-datagrid/react-query`.
- Row and column virtualization, with optional dynamic row heights.
- **Tree data:** hierarchical rows from `getDataPath`, `getChildren` or `getParentId`.
  - Parent rows missing from the data are created automatically.
  - `meta.aggregation` shows totals on parent rows.
  - Filtering keeps the ancestors of matching rows, and selecting a parent selects all its descendants.
  - The grid uses `treegrid` roles and supports arrow-key navigation.
  - The ref has `expandAll()` and `collapseAll()`.
- CSV and Excel export of selected, loaded or all rows. Grouped headers become merged cells in Excel.

### Columns

- Grouped headers. Drag and drop respects the hierarchy: children move among their siblings, and a group moves as one unit.
- Resize and autosize, pin left or right, show and hide, cell and header alignment, and a columns sidebar.

### Finding and selecting rows

- Multi-column sorting, on the client or the server.
- Text, number, date and set filters, floating filters, quick search and filter chips.
- Single or multiple row selection with checkboxes, including select-all across server pages.
- Excel-style cell ranges, with copy as TSV.

### Fitting in

- Saving and restoring layouts:
  - column layout, sort and filters are saved through a storage adapter (localStorage by default);
  - undo and redo;
  - saved views;
  - versioned config with migrations.
- Look:
  - theming with CSS-variable tokens;
  - five presets: Material, Ant Design, Bootstrap, Chakra and shadcn/ui;
  - light and dark mode, and three densities.
- Language and keyboard:
  - i18n and RTL;
  - configurable hotkeys;
  - full keyboard navigation and ARIA grid roles.
- A headless entry point, `@normanaranez/react-datagrid/headless`.

### Defaults to know about

- The columns sidebar is enabled by default (`sidebar.enabled: true`).
- Number columns sort ascending on the first click.
- In CSV export, cells that start with `=`, `+`, `-` or `@` get a leading `'`, so spreadsheets don't run them as formulas.

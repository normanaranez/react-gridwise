'use client';
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ForwardedRef,
  type ReactElement,
  type Ref,
} from 'react';
import { flushSync } from 'react-dom';
import type { ViewsApi } from './features/persistence/views';
import { useFormatForDisplay } from '@tanstack/react-hotkeys';
import type { RowData } from '@tanstack/react-table';
import type { DataGridProps, DataGridRef, ExportOptions, GridColumn, GridColumnDef, GridLocale, SidebarTab } from './types';
import type { TreeState } from './features/tree/useTreeData';
import { useDataGrid } from './core/useDataGrid';
import { isSystemColumn } from './core/columns';
import {
  buildExportHeaderRows,
  countVisible,
  defaultTheme,
  exportCsv,
  filterSelected,
  fitWidths,
  formatValue,
  getCopyValue,
  getExportValue,
  getLeafIds,
  groupInsertIndex,
  innerWidth,
  isServerNode,
  mergeBounds,
  mergeExportOptions,
  parseConfig,
  pickExportColumns,
  rangeToMatrix,
  resolveHotkeys,
  resolveSidebarTabs,
  resolveTheme,
  themeToCssVars,
  toTsv,
  TREE_COLUMN_ID,
  writeClipboard,
  type ExportTable,
  type NavigationKey,
} from '@gridwise/core';
import { ownElement } from './components/ownElement';
import { GridUiContext, type GridUiContextValue } from './components/GridContext';
import type { ColumnLayout } from './components/layout';
import { Header } from './components/Header/Header';
import { VirtualBody, LOADING_MORE_ROWS } from './components/Body/VirtualBody';
import { Toolbar } from './components/Toolbar/Toolbar';
import { ColumnsSidebar } from './components/Sidebar/ColumnsSidebar';
import { Empty, ErrorState, Loading } from './components/Overlay/Overlays';
import { ShortcutsDialog } from './components/Overlay/ShortcutsDialog';
import { FilterChips } from './features/filter/FilterChips';
import { createSelectionColumn } from './features/selection/SelectionColumn';
import { createExpandColumn, detailModeOf, detailToggleOf, setAllDetails, setDetail, type DetailTable } from './features/detail/useMasterDetail';
import { useGridVirtualizer } from './features/virtual/useGridVirtualizer';
import { useGridHotkeys } from './features/hotkeys/useGridHotkeys';
import { LocaleProvider } from './features/i18n/LocaleProvider';
import { useThemeContext } from './theme/ThemeProvider';
import { GroupPanel, GROUP_PANEL_ID } from './features/grouping/GroupPanel';
import { toggleGroupRow } from './features/grouping/toggleGroup';
import { useWarnOnce } from './core/warnOnce';
import { ColumnDndContext, type DropRect } from './features/dnd/HeaderDndContext';
import { FooterTotals } from './features/grouping/FooterTotals';
import { SelectionSummary } from './features/selection/SelectionSummary';
import { useStickyStacks } from './features/pinnedRows/useStickyStacks';
import { useFillHandle } from './features/fill/useFillHandle';
import { useRowDrag } from './features/rowDrag/useRowDrag';
import { createDragColumn } from './features/rowDrag/DragColumn';
import { RowDragPreview } from './features/rowDrag/RowDragPreview';
import { Pager } from './features/pagination/Pager';
import { PinnedRows } from './features/pinnedRows/PinnedRows';
import { CellMenu, type CellMenuTarget } from './features/menu/CellMenu';
import { Announcer, type AnnouncerHandle } from './components/Announcer';
import type { EditingInternal } from './features/editing/useCellEditing';

/** Keys and pastes aimed at the grid or a cell, not at an editor or a control inside a cell, header or detail panel. */
const INTERACTIVE =
  '[data-dg-detail], .dg-editor-wrap, input, select, textarea, button, a[href], [contenteditable="true"], [tabindex]:not([role="gridcell"]):not([role="grid"]):not([role="treegrid"])';
function isGridTarget(target: EventTarget | null, grid: HTMLElement): boolean {
  if (!(target instanceof HTMLElement) || !grid.contains(target)) return false;
  const hit = target.closest(INTERACTIVE);
  return !hit || !grid.contains(hit);
}

function sumSizes<TData extends RowData>(cols: GridColumn<TData>[]): number {
  let s = 0;
  for (const c of cols) s += c.getSize();
  return s;
}

/**
 * Footer row count. In tree mode the visible rows (including folder rows and
 * excluding collapsed ones) don't compare with the data length, so count the
 * whole filtered tree against the whole tree instead.
 */
function footerCount<TData>(tree: TreeState<TData> | null, shown: number, total: number | undefined, locale: GridLocale): string {
  if (!tree) return locale.rowsCount(shown, total);
  const all = tree.model.all.length;
  const kept = countVisible(tree.visible);
  return kept === all ? locale.rowsCount(all, undefined) : locale.rowsCount(kept, all);
}

function DataGridInner<TData extends RowData>(props: DataGridProps<TData>, ref: ForwardedRef<DataGridRef<TData>>) {
  const {
    selectionMode = 'none',
    checkboxSelection = selectionMode === 'multiple',
    overscan = 8,
    columnOverscan = 2,
    loadMoreThreshold = 10,
    floatingFilters = false,
    showToolbar = true,
    copyHeaders = false,
    classNames = {},
    sidebar,
    height = 480,
    width = '100%',
  } = props;
  const sidebarTabs = resolveSidebarTabs(sidebar);
  // With every tab off there is nothing to show, so there is no sidebar or toggle.
  const sidebarEnabled = (sidebar?.enabled ?? true) && sidebarTabs.length > 0;
  // The panel shown lives here, not in the sidebar, so `ref.openSidebar(tab)` can choose it.
  const [chosenTab, setSidebarTab] = useState<SidebarTab | undefined>(sidebar?.defaultTab);
  // A tab that isn't shown (an old defaultTab, or one turned off later) falls back to the first.
  const sidebarTab: SidebarTab = chosenTab && sidebarTabs.includes(chosenTab) ? chosenTab : (sidebarTabs[0] ?? 'columns');
  // Where focus goes when a panel opened from outside (no button strip) closes: the control that opened it.
  const sidebarOpener = useRef<HTMLElement | null>(null);
  useWarnOnce(
    props.toolbarControls?.sidebarToggle !== undefined,
    '[DataGrid] toolbarControls.sidebarToggle is deprecated and does nothing: the sidebar has its own buttons. Use ref.openSidebar() for your own control.',
  );
  const isRtl = props.dir === 'rtl';

  /* ------------------------------ grid model ----------------------------- */

  const systemColumns = useMemo(() => {
    const cols: GridColumnDef<TData>[] = [];
    if (props.rowDrag) cols.push(createDragColumn<TData>());
    // Tree data uses row expansion itself, so it takes precedence over master-detail.
    if (props.renderDetail && !props.treeData) cols.push(createExpandColumn<TData>());
    if (checkboxSelection && selectionMode !== 'none') cols.push(createSelectionColumn<TData>());
    return cols;
  }, [checkboxSelection, selectionMode, props.renderDetail, props.treeData, props.rowDrag]);

  const themeCtx = useThemeContext();
  // The provider's density is what a grid starts with; its own `initialConfig`, a saved layout and the user come first.
  const initialConfig = themeCtx.density ? { density: themeCtx.density, ...props.initialConfig } : props.initialConfig;
  const grid = useDataGrid<TData>({ ...props, ...(initialConfig ? { initialConfig } : {}), selectionMode, systemColumns });
  const { table, config, rows, data, locale } = grid;

  /* -------------------------------- theme -------------------------------- */

  const theme = useMemo(() => resolveTheme(props.theme ?? themeCtx.theme, defaultTheme), [props.theme, themeCtx.theme]);
  const colorMode = props.colorMode ?? themeCtx.colorMode ?? 'light';
  const { density } = config;
  const cssVars = useMemo(() => themeToCssVars(theme, colorMode, density), [theme, colorMode, density]);
  const rowHeight = props.rowHeight ?? theme.density[density].rowHeight;
  const headerHeight = theme.density[density].headerHeight;

  /* -------------------------------- layout ------------------------------- */

  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [portal, setPortal] = useState<HTMLElement | null>(null);

  const start = table.getStartVisibleLeafColumns();
  const center = table.getCenterVisibleLeafColumns();
  const end = table.getEndVisibleLeafColumns();
  const startWidth = sumSizes(start);
  const centerWidth = sumSizes(center);
  const endWidth = sumSizes(end);
  const centerSizes = useMemo(() => center.map((c) => c.getSize()), [center]);

  const headerLevels = table.getHeaderGroups().length;
  const headerRowCount = headerLevels + (floatingFilters ? 1 : 0);
  const loadingMore = data.isServer && data.hasNextPage && rows.length > 0 && data.isFetching;
  const rowCount = rows.length + (loadingMore ? LOADING_MORE_ROWS : 0);

  const pinnedTopCount = props.pinnedTopRows?.length ?? 0;
  const pinnedBottomCount = props.pinnedBottomRows?.length ?? 0;
  const stacks = useStickyStacks(scrollRef, [pinnedTopCount, pinnedBottomCount, !!props.showFooterTotals, headerRowCount]);

  const { rowVirtualizer, columnVirtualizer } = useGridVirtualizer({
    scrollRef,
    rowCount,
    rowHeight,
    getRowKey: (i) => rows[i]?.id ?? `__skeleton_${i}`,
    dynamicRowHeight: !!props.dynamicRowHeight || !!props.renderDetail,
    overscan,
    centerColumnSizes: centerSizes,
    startPinnedWidth: startWidth,
    endPinnedWidth: endWidth,
    columnOverscan,
    isRtl,
    headerHeight: headerHeight * headerRowCount,
    // Row offsets start below the top stack, so a row aligned to the bottom must
    // clear both stacks: the top one pushes it down, the bottom one covers it.
    footerHeight: stacks.top + stacks.bottom,
  });

  const virtualColumns = columnVirtualizer.getVirtualItems();
  const layout: ColumnLayout<TData> = useMemo(() => {
    const first = virtualColumns[0]?.index ?? 0;
    const last = virtualColumns[virtualColumns.length - 1]?.index ?? center.length - 1;
    const visibleCenter = center.slice(first, last + 1);
    let offset = 0;
    for (let i = 0; i < first; i++) offset += center[i]?.getSize() ?? 0;
    const displayColumns = [...start, ...center, ...end];
    return {
      start,
      center,
      end,
      startWidth,
      centerWidth,
      endWidth,
      totalWidth: startWidth + centerWidth + endWidth,
      visibleCenter,
      centerOffset: offset,
      centerRange: [offset, offset + sumSizes(visibleCenter)],
      displayColumns,
      ariaColIndex: new Map(displayColumns.map((c, i) => [c.id, i + 1])),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start, center, end, startWidth, centerWidth, endWidth, virtualColumns]);

  /* --------------------------- keyboard & focus -------------------------- */

  const keyboardNav = useRef(false);
  // The latest editing state, for focus code running in animation frames.
  const editingRef = useRef(grid.editing);
  editingRef.current = grid.editing;
  const rowsRef = useRef(rows);
  rowsRef.current = rows;
  const detailTable = table as unknown as DetailTable<TData>;
  const focused = table.getFocusedCell();
  const focusedKey = focused ? `${focused.row.id}::${focused.column.id}` : null;

  useEffect(() => {
    if (!focused || !keyboardNav.current) return;
    keyboardNav.current = false;
    const rowIndex = rows.findIndex((r) => r.id === focused.row.id);
    if (rowIndex >= 0) rowVirtualizer.scrollToIndex(rowIndex, { align: 'auto' });
    const centerIndex = center.findIndex((c) => c.id === focused.column.id);
    if (centerIndex >= 0) columnVirtualizer.scrollToIndex(centerIndex, { align: 'auto' });
    const id = requestAnimationFrame(() => {
      // An open editor keeps focus; the cell gets it back when the editor closes.
      if (editingRef.current.active) return;
      const el = ownElement(
        scrollRef.current,
        `[data-row-id="${CSS.escape(focused.row.id)}"] [data-col-id="${CSS.escape(focused.column.id)}"]`,
      );
      el?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedKey]);

  const navColumns = useMemo(() => layout.displayColumns.filter((c) => !isSystemColumn(c.id)), [layout.displayColumns]);

  /* ------------------------------- editing ------------------------------- */

  const editing = grid.editing as EditingInternal<TData>;
  const announcerRef = useRef<AnnouncerHandle>(null);

  /** Moves focus to a cell and puts DOM focus on it, even when it is already the focused cell. */
  /** Focuses a cell. When its row is gone by then (filtered out by the edit), the row now at `fallbackIndex` gets it. */
  const focusCell = useCallback(
    (rowId: string, columnId: string, fallbackIndex?: number) => {
      keyboardNav.current = true;
      table.setFocusedCell(rowId, columnId);
      requestAnimationFrame(() => {
        // An editor opened since (Tab, double-click): it keeps focus.
        if (editingRef.current.active) return;
        let id = rowId;
        const latest = rowsRef.current;
        if (fallbackIndex !== undefined && latest.length && !latest.some((r) => r.id === rowId)) {
          id = (latest[Math.min(fallbackIndex, latest.length - 1)] as (typeof latest)[number]).id;
          table.setFocusedCell(id, columnId);
        }
        const el = ownElement(
          scrollRef.current,
          `[data-row-id="${CSS.escape(id)}"] [role="gridcell"][data-col-id="${CSS.escape(columnId)}"]`,
        );
        el?.focus({ preventScroll: true });
      });
    },
    [table],
  );

  // A new page: start at its top, and keep keyboard focus on a row that is on screen.
  const pageKey = grid.pagination ? `${grid.pagination.pageIndex}:${grid.pagination.pageSize}` : '';
  const lastPageKey = useRef(pageKey);
  // Read during render: by the time the effect runs, the focused row has left the DOM and taken focus with it.
  const gridHadFocus = useRef(false);
  if (lastPageKey.current !== pageKey) gridHadFocus.current = !!scrollRef.current?.contains(document.activeElement);
  useEffect(() => {
    if (lastPageKey.current === pageKey) return;
    lastPageKey.current = pageKey;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    const cell = table.getFocusedCell();
    const first = rowsRef.current[0];
    if (cell && first && gridHadFocus.current) focusCell(first.id, cell.column.id, 0);
  }, [pageKey, table, focusCell]);

  /** The next or previous editable cell in display order, wrapping across rows; null at the grid's ends. */
  const nextEditable = useCallback(
    (rowId: string, columnId: string, dir: 1 | -1, sameRow: boolean) => {
      let r = rows.findIndex((x) => x.id === rowId);
      let c = navColumns.findIndex((x) => x.id === columnId);
      if (r < 0 || c < 0) return null;
      for (let guard = 0; guard < rows.length * navColumns.length; guard++) {
        c += dir;
        if (c < 0 || c >= navColumns.length) {
          if (sameRow) return null;
          r += dir;
          if (r < 0 || r >= rows.length) return null;
          c = dir > 0 ? 0 : navColumns.length - 1;
        }
        const row = rows[r];
        const col = navColumns[c];
        if (row && col && editing.isEditable(row, col.id) && editing.editorOf(col.id) !== 'checkbox') return { rowId: row.id, columnId: col.id };
      }
      return null;
    },
    [rows, navColumns, editing],
  );

  // After a commit closes an editor: move focus as Enter (down/up) or Tab (next/previous editable cell) would.
  useEffect(() => {
    editing.setAnnouncer((text) => announcerRef.current?.announce(text));
    editing.setMoveHandler((move, from) => {
      if (move === 'none') {
        // Closed from code (stopEditing) while the editor had focus: keep the user's place. A blur to elsewhere
        // leaves focus where the user put it.
        if (scrollRef.current?.contains(document.activeElement)) {
          focusCell(from.rowId, from.columnId, Math.max(0, rows.findIndex((x) => x.id === from.rowId)));
        }
        return;
      }
      if (move === 'down' || move === 'up') {
        const i = rows.findIndex((x) => x.id === from.rowId);
        const target = rows[i + (move === 'down' ? 1 : -1)];
        focusCell(target && !isServerNode(target.original) ? target.id : from.rowId, from.columnId);
        return;
      }
      const next = nextEditable(from.rowId, from.columnId, move === 'next' ? 1 : -1, false);
      if (!next) {
        focusCell(from.rowId, from.columnId);
        return;
      }
      keyboardNav.current = true;
      table.setFocusedCell(next.rowId, next.columnId);
      editing.start(next.rowId, next.columnId);
    });
    return () => {
      editing.setMoveHandler(null);
      editing.setAnnouncer(null);
    };
  }, [editing, rows, focusCell, nextEditable]);

  const moveRowEditor = useCallback(
    (rowId: string, columnId: string, move: 'next' | 'previous') => {
      const next = nextEditable(rowId, columnId, move === 'next' ? 1 : -1, true);
      if (!next) return;
      table.setFocusedCell(next.rowId, next.columnId);
      editing.start(next.rowId, next.columnId);
    },
    [nextEditable, table, editing],
  );

  // Typing a printable character on an editable cell starts editing with it. Capture phase, so it runs
  // before the grid's shortcuts (a key bound to a shortcut still types into the cell).
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !editing.hasEditableColumns) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      // Only keys aimed at the grid or a cell: an open editor, detail panels and header controls keep theirs.
      if (!isGridTarget(e.target, el) || editingRef.current.active) return;
      const f = table.getFocusedCell();
      if (!f || !editing.isEditable(f.row, f.column.id)) return;
      const editor = editing.editorOf(f.column.id);
      if (editor === 'checkbox') return;
      e.preventDefault();
      e.stopPropagation();
      editing.start(f.row.id, f.column.id, editor === 'select' ? undefined : e.key);
    };
    el.addEventListener('keydown', onKeyDown, true);
    return () => el.removeEventListener('keydown', onKeyDown, true);
  }, [table, editing]);

  // Paste uses the browser's own paste event (Mod+V, Edit menu, context menu), so it needs no clipboard permission.
  // Its binding can only be turned off.
  const pasteBinding = props.hotkeys?.bindings?.paste;
  const pasteEnabled = props.hotkeys?.enabled !== false && pasteBinding !== null;
  useWarnOnce(
    pasteBinding !== undefined && pasteBinding !== null && pasteBinding !== 'Mod+V',
    '[DataGrid] hotkeys.bindings.paste can only be null (paste off). Paste follows the browser\'s paste shortcut.',
  );
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !editing.hasEditableColumns || !pasteEnabled) return;
    const onPaste = (e: ClipboardEvent) => {
      if (!isGridTarget(e.target, el) || editingRef.current.active) return;
      const text = e.clipboardData?.getData('text/plain');
      if (!text) return;
      e.preventDefault();
      editing.paste(text);
    };
    el.addEventListener('paste', onPaste);
    return () => el.removeEventListener('paste', onPaste);
  }, [editing, pasteEnabled]);

  const navigate = useCallback(
    (key: NavigationKey, extend: boolean) => {
      keyboardNav.current = true;
      const swap = (d: 'left' | 'right') => (isRtl ? (d === 'left' ? 'right' : 'left') : d);
      const focusedNow = table.getFocusedCell();
      if (key === 'activate' || key === 'edit' || key === 'editEmpty' || key === 'escape') {
        if (!focusedNow) return;
        // F2 on a header renames its column (HeaderCell), so it must not edit the cell focused before.
        if (key === 'edit' && props.columnRenaming && document.activeElement?.closest('[role="columnheader"]')) return;
        const { row, column } = focusedNow;
        if (key === 'activate' && grid.isGroupRow(row)) {
          toggleGroupRow(row);
          return;
        }
        if (key === 'escape') {
          editing.clearError(row.id, column.id);
          return;
        }
        // Backspace with a multi-cell range clears it (Macs have no Delete key).
        if (key === 'editEmpty' && table.getSelectedCellCount() > 1) {
          editing.clear();
          return;
        }
        if (!editing.isEditable(row, column.id)) return;
        if (editing.editorOf(column.id) === 'checkbox') {
          if (key === 'activate') editing.toggle(row.id, column.id);
          return;
        }
        editing.start(row.id, column.id, key === 'editEmpty' ? '' : undefined);
        return;
      }
      // Grouped rows: on a group row (any column) → expands and ← collapses or goes to the parent group;
      // ← on a data row's first column focuses its group row.
      if (grid.grouped && !extend && focusedNow && (key === 'left' || key === 'right')) {
        const row = focusedNow.row;
        const forward = key === 'right';
        const parent = row.getParentRow();
        if (grid.isGroupRow(row)) {
          if (forward !== row.getIsExpanded()) {
            toggleGroupRow(row, forward);
            return;
          }
          if (!forward && parent) {
            table.setFocusedCell(parent.id, focusedNow.column.id);
            return;
          }
          if (!forward) return;
        } else if (!forward && parent && grid.isGroupRow(parent) && focusedNow.column.id === navColumns[0]?.id) {
          table.setFocusedCell(parent.id, focusedNow.column.id);
          return;
        }
      }
      if (key === 'up' || key === 'down' || key === 'left' || key === 'right') {
        const dir = key === 'left' || key === 'right' ? swap(key) : key;
        // Tree data: on the tree column, → expands and ← collapses (or goes to the parent).
        const focused = table.getFocusedCell();
        if (!extend && focused && focused.column.id === TREE_COLUMN_ID && (key === 'left' || key === 'right')) {
          const row = focused.row;
          const forward = key === 'right';
          if (forward && row.getCanExpand() && !row.getIsExpanded()) {
            row.toggleExpanded(true);
            return;
          }
          if (!forward && row.getCanExpand() && row.getIsExpanded()) {
            row.toggleExpanded(false);
            return;
          }
          const parent = row.getParentRow();
          if (!forward && parent) {
            table.setFocusedCell(parent.id, TREE_COLUMN_ID);
            return;
          }
        }
        if (!table.getFocusedCell()) {
          const r = rows[0];
          const c = navColumns[0];
          if (r && c) table.setFocusedCell(r.id, c.id);
          return;
        }
        if (extend) table.extendCellSelection(dir);
        else table.moveCellSelection(dir);
        return;
      }
      const cur = table.getFocusedCell();
      const rowIndex = cur ? rows.findIndex((r) => r.id === cur.row.id) : 0;
      const colId = cur?.column.id ?? navColumns[0]?.id;
      const page = Math.max(1, Math.floor((scrollRef.current?.clientHeight ?? 400) / rowHeight) - headerRowCount);
      let r = rowIndex;
      let c = colId;
      if (key === 'home') c = navColumns[0]?.id;
      else if (key === 'end') c = navColumns[navColumns.length - 1]?.id;
      else if (key === 'pageUp') r = Math.max(0, rowIndex - page);
      else if (key === 'pageDown') r = Math.min(rows.length - 1, rowIndex + page);
      else if (key === 'gridStart') {
        r = 0;
        c = navColumns[0]?.id;
      } else if (key === 'gridEnd') {
        r = rows.length - 1;
        c = navColumns[navColumns.length - 1]?.id;
      }
      const row = rows[r];
      if (row && c) table.setFocusedCell(row.id, c);
    },
    [table, rows, navColumns, isRtl, rowHeight, headerRowCount, grid.grouped, grid.isGroupRow, props.columnRenaming],
  );

  /** Column the keyboard is on: the focused header or the focused cell. */
  const getFocusedColumnId = useCallback((): string | null => {
    const active = document.activeElement as HTMLElement | null;
    const header = active?.closest<HTMLElement>('[role="columnheader"][data-col-id]');
    if (header && rootRef.current?.contains(header)) return header.dataset.colId ?? null;
    return table.getFocusedCell()?.column.id ?? null;
  }, [table]);

  /**
   * Data rows in display order: a collapsed group stands for every row inside it, and group rows
   * and server placeholder rows are left out (they aren't data).
   */
  const dataRowsInOrder = useCallback(
    () =>
      table.getRowModel().rows.flatMap((r) => {
        if (isServerNode(r.original)) return [];
        if (!grid.isGroupRow(r)) return [r];
        if (r.getIsExpanded()) return [];
        return r.getLeafRows().filter((l) => !l.getIsGrouped() && !isServerNode(l.original));
      }),
    [table, grid],
  );

  /* ------------------------------ clipboard ------------------------------ */

  const copySelection = useCallback(async (withHeaders: boolean = copyHeaders): Promise<string> => {
    const bounds = mergeBounds(table.getCellSelectionBounds());
    const indexes = table.getCellSelectionColumnIndexes();
    const byIndex: string[] = [];
    for (const [id, i] of Object.entries(indexes)) byIndex[i] = id;
    const modelRows = table.getRowModel().rows;
    let text = '';
    if (bounds && table.getSelectedCellCount() > 1) {
      const cols: number[] = [];
      for (let c = bounds.minColumnIndex; c <= bounds.maxColumnIndex; c++) {
        const id = byIndex[c];
        if (id && !isSystemColumn(id)) cols.push(c);
      }
      const matrix = rangeToMatrix(
        { ...bounds, minColumnIndex: 0, maxColumnIndex: cols.length - 1 },
        (r, ci) => {
          const row = modelRows[r];
          const id = byIndex[cols[ci] as number] as string;
          return row ? getCopyValue(row.getValue(id), row.original, grid.getColumnInfo(id)?.meta) : '';
        },
        withHeaders ? (ci) => grid.getLabel(byIndex[cols[ci] as number] as string) : undefined,
      );
      text = toTsv(matrix);
    } else {
      const selected = dataRowsInOrder().filter((r) => grid.selection.isSelected(r.id));
      const source = selected;
      if (source.length) {
        const cols = navColumns.filter((c) => c.columnDef.meta?.exportable !== false);
        const matrix: unknown[][] = source.map((row) =>
          cols.map((c) => getCopyValue(row.getValue(c.id), row.original, c.columnDef.meta)),
        );
        if (withHeaders) matrix.unshift(cols.map((c) => grid.getLabel(c.id)));
        text = toTsv(matrix);
      } else {
        const f = table.getFocusedCell();
        if (f) text = toTsv([[getCopyValue(f.getValue(), f.row.original, f.column.columnDef.meta)]]);
      }
    }
    if (text) await writeClipboard(text);
    return text;
  }, [table, grid, navColumns, copyHeaders, dataRowsInOrder]);

  /* -------------------------------- export ------------------------------- */

  const [exportProgress, setExportProgress] = useState<{ loaded: number; total?: number } | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportAbort = useRef<AbortController | null>(null);

  const exportData = useCallback(
    async (given: ExportOptions) => {
      const options = mergeExportOptions(given, props.exportDefaults);
      const scope = options.scope ?? (data.isServer ? 'loaded' : 'all');
      const cols = pickExportColumns(navColumns, grid.table.getAllLeafColumns().filter((c) => !isSystemColumn(c.id)), options.columns);
      const leaves = cols.map((c) => {
        const node = grid.columnIndex.get(c.id);
        const path: { id: string; label: string }[] = [];
        let cur = node;
        while (cur) {
          path.unshift({ id: cur.id, label: grid.getLabel(cur.id) });
          cur = cur.parentId ? grid.columnIndex.get(cur.parentId) : undefined;
        }
        return { id: c.id, path };
      });
      const valueOf = (original: TData, index: number, col: GridColumn<TData>) =>
        getExportValue(col.accessorFn ? col.accessorFn(original, index) : undefined, original, col.columnDef.meta);

      let originals: TData[];
      // "Select all" across pages: the selected rows include ones that are not loaded. A group's or a tree's are not fetched:
      // the selection can't tell which of them were unticked with their group or parent.
      const selection = grid.selection.state;
      const allSelected = scope === 'selected' && selection.mode === 'all';
      const fetchSelected = allSelected && !grid.serverGroups && !grid.tree;
      if ((scope === 'all' || fetchSelected) && data.isServer && props.fetchAllForExport) {
        const controller = new AbortController();
        exportAbort.current = controller;
        setExportProgress({ loaded: 0 });
        try {
          originals = await props.fetchAllForExport({
            sorting: config.sorting,
            columnFilters: config.columnFilters,
            globalFilter: config.globalFilter ?? '',
            signal: controller.signal,
            onProgress: (loaded, total) => setExportProgress(total === undefined ? { loaded } : { loaded, total }),
          });
        } finally {
          setExportProgress(null);
          exportAbort.current = null;
        }
        if (controller.signal.aborted) return;
        if (allSelected) originals = filterSelected(originals, selection, props.getRowId);
      } else if (grid.serverGroups) {
        // Server grouping: loaded rows, whether their group is open or not.
        originals = scope === 'selected' ? grid.selection.selectedRows() : grid.serverGroups.loadedRows();
      } else if (scope === 'selected') {
        originals = dataRowsInOrder().filter((r) => grid.selection.isSelected(r.id)).map((r) => r.original);
      } else {
        originals = dataRowsInOrder().map((r) => r.original);
      }
      const selectable = props.isRowSelectable;
      if (allSelected && selectable) originals = originals.filter((o) => selectable(o));

      const exportTable: ExportTable = {
        headerRows: buildExportHeaderRows(leaves),
        columns: cols.map((c) => ({ id: c.id, label: grid.getLabel(c.id), width: c.getSize() })),
        rows: originals.map((o, i) => cols.map((c) => valueOf(o, i, c))),
      };
      const fileName = options.fileName ?? 'export';
      const includeHeaders = options.includeHeaders ?? true;
      if (options.format === 'xlsx') {
        const { exportExcel } = await import('@gridwise/core/export-excel');
        await exportExcel(exportTable, fileName, includeHeaders, options.sheetName);
      } else {
        exportCsv(exportTable, fileName, includeHeaders, { delimiter: options.csvDelimiter, decimal: options.csvDecimal });
      }
      props.onExport?.({ ...options, scope });
    },
    [navColumns, grid, data.isServer, props, config, dataRowsInOrder],
  );

  /* ----------------------------- views (ref) ----------------------------- */

  // `ref.views` is one live object: its fields read the latest views, and its actions commit at once, so app code
  // that calls an action and then re-renders its own controls sees the change.
  const viewsLatest = useRef(grid.views);
  viewsLatest.current = grid.views;
  const liveViews = useMemo<ViewsApi>(() => {
    const now = (fn: (v: ViewsApi) => void) => flushSync(() => fn(viewsLatest.current));
    return {
      get state() {
        return viewsLatest.current.state;
      },
      get activeView() {
        return viewsLatest.current.activeView;
      },
      get modified() {
        return viewsLatest.current.modified;
      },
      apply: (id) => now((v) => v.apply(id)),
      saveAsNew: (name) => now((v) => v.saveAsNew(name)),
      saveActive: () => now((v) => v.saveActive()),
      rename: (id, name) => now((v) => v.rename(id, name)),
      duplicate: (id) => now((v) => v.duplicate(id)),
      remove: (id) => now((v) => v.remove(id)),
      setDefault: (id) => now((v) => v.setDefault(id)),
      clearActive: () => now((v) => v.clearActive()),
    };
  }, []);

  /* ------------------------------- autosize ------------------------------ */

  const autosize = useCallback(
    (columnIds?: string[]) => {
      const root = scrollRef.current;
      if (!root) return;
      const ids = columnIds ?? navColumns.map((c) => c.id);
      const sizes: Record<string, number> = {};
      for (const id of ids) {
        const col = table.getColumn(id);
        if (!col || isSystemColumn(id) || col.columnDef.meta?.resizable === false) continue;
        const selector = `[data-col-id="${CSS.escape(id)}"]`;
        let max = 0;
        root.querySelectorAll<HTMLElement>(`.dg-cell${selector} > .dg-cell-content`).forEach((el) => {
          max = Math.max(max, el.scrollWidth);
        });
        const header = root.querySelector<HTMLElement>(`[role="columnheader"]${selector}`);
        if (header) {
          const label = header.firstElementChild?.nextElementSibling ?? header.firstElementChild;
          max = Math.max(max, (label as HTMLElement | null)?.scrollWidth ?? 0, 0) + 48;
        }
        const padding = theme.density[density].cellPaddingX * 2 + 4;
        const min = col.columnDef.minSize ?? 48;
        const maxSize = col.columnDef.maxSize ?? 1000;
        sizes[id] = Math.round(Math.min(maxSize, Math.max(min, max + padding)));
      }
      if (Object.keys(sizes).length) grid.actions.setColumnSizes(sizes);
    },
    [navColumns, table, grid.actions, theme, density],
  );

  /* ---------------------------- size to fit ----------------------------- */

  // `record` adds an undo step (menu, ref); automatic fits (`fitColumns`) don't.
  const fitToWidth = (record: boolean) => {
    const width = scrollRef.current ? innerWidth(scrollRef.current) : 0;
    if (!width) return;
    let available = width;
    const fit: { id: string; size: number; minSize?: number; maxSize?: number }[] = [];
    for (const col of table.getVisibleLeafColumns()) {
      const meta = col.columnDef.meta;
      if (isSystemColumn(col.id) || meta?.fit === false || meta?.resizable === false) available -= col.getSize();
      else fit.push({ id: col.id, size: col.getSize(), minSize: col.columnDef.minSize, maxSize: col.columnDef.maxSize });
    }
    const changed: Record<string, number> = {};
    for (const [id, size] of Object.entries(fitWidths(fit, available))) {
      if (size !== table.getColumn(id)?.getSize()) changed[id] = size;
    }
    const columnIds = Object.keys(changed);
    if (!columnIds.length) return;
    if (record) grid.actions.setColumnSizes(changed);
    else {
      grid.configApi.update((c) => ({ ...c, columnSizing: { ...c.columnSizing, ...changed } }), { type: 'resize', columnIds }, { history: false });
    }
  };
  const fitRef = useRef(fitToWidth);
  fitRef.current = fitToWidth;
  const sizeColumnsToFit = useCallback(() => fitRef.current(true), []);

  const fitColumns = !!props.fitColumns;
  const visibleLeafKey = table.getVisibleLeafColumns().map((c) => c.id).join('\u0000');
  // Fit once the stored layout is read, then again when the grid's width or the visible columns change.
  useEffect(() => {
    const el = scrollRef.current;
    if (!fitColumns || !grid.configApi.hydrated || !el) return;
    fitRef.current(false);
    let last = innerWidth(el);
    const observer = new ResizeObserver(() => {
      const width = innerWidth(el);
      if (width === last) return;
      last = width;
      fitRef.current(false);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fitColumns, grid.configApi.hydrated, visibleLeafKey]);

  /* -------------------------------- hotkeys ------------------------------ */

  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [cellMenu, setCellMenu] = useState<CellMenuTarget | null>(null);
  const cellContextMenu = !!props.cellContextMenu;
  // The ContextMenu key and Shift+F10 open the cell menu on the focused cell, as a right-click would.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !cellContextMenu) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey))) return;
      if (!isGridTarget(e.target, el) || editingRef.current.active) return;
      const f = table.getFocusedCell();
      const anchor = f
        ? ownElement(el, `[data-row-id="${CSS.escape(f.row.id)}"] [role="gridcell"][data-col-id="${CSS.escape(f.column.id)}"]`)
        : null;
      if (!f || !anchor) return;
      e.preventDefault();
      setCellMenu({ rowId: f.row.id, columnId: f.column.id, anchor });
    };
    el.addEventListener('keydown', onKeyDown);
    return () => el.removeEventListener('keydown', onKeyDown);
  }, [table, cellContextMenu]);
  const [filterOpenFor, setFilterOpenFor] = useState<string | null>(null);
  const format = useFormatForDisplay();
  const bindings = useMemo(() => resolveHotkeys(props.hotkeys), [props.hotkeys]);
  const formatHotkey = useCallback(
    (action: string) => {
      const k = bindings[action as keyof typeof bindings];
      return k && props.hotkeys?.enabled !== false ? format(k as Parameters<typeof format>[0]) : undefined;
    },
    [bindings, format, props.hotkeys?.enabled],
  );

  const alignFocused = (align: 'left' | 'center' | 'right') => {
    const id = getFocusedColumnId();
    if (!id) return;
    const isHeader = !!(document.activeElement as HTMLElement | null)?.closest('[role="columnheader"]');
    const isGroup = (grid.columnIndex.get(id)?.children.length ?? 0) > 0;
    grid.actions.setAlign(id, isHeader && isGroup ? 'header' : 'cell', align);
  };

  const fill = useFillHandle(table, editing, props.fillHandle);
  const labelColumn = navColumns[0];
  const rowDrag = useRowDrag<TData>({
    enabled: !!props.rowDrag,
    // Sorted or grouped, the screen order isn't the data order: a drop position would mean nothing.
    disabled: config.sorting.length > 0 || grid.grouped,
    tree: !!grid.tree,
    rows,
    isDroppable: (row) => !grid.isGroupRow(row) && !isServerNode(row.original) && !grid.tree?.model.fillers.has(row.original),
    scrollRef,
    rowVirtualizer,
    onRowDrop: props.onRowDrop,
    canDropRow: props.canDropRow,
    announce: editing.announce,
    labelOf: (row) =>
      labelColumn ? formatValue(row.getValue(labelColumn.id), row.original, labelColumn.columnDef.meta, locale.code) || row.id : row.id,
    locale,
    refocus: (rowId) =>
      requestAnimationFrame(() => {
        ownElement(scrollRef.current, `[data-row-id="${CSS.escape(rowId)}"] [data-dg-drag-handle]`)?.focus();
      }),
  });
  const fillDown = () => {
    const filled = editing.fillDown();
    const c = filled && editing.getRangeContext();
    const first = c && filled && c.rows[filled.minRowIndex];
    const last = c && filled && c.rows[filled.maxRowIndex];
    const firstColumn = c && filled && c.columnIds[filled.minColumnIndex];
    const lastColumn = c && filled && c.columnIds[filled.maxColumnIndex];
    if (first && last && firstColumn && lastColumn) {
      table.selectCellRange({ anchorRowId: first.id, anchorColumnId: firstColumn, focusRowId: last.id, focusColumnId: lastColumn });
    }
  };

  useGridHotkeys(rootRef, scrollRef, props.hotkeys, {
    navigate,
    editable: editing.hasEditableColumns,
    actions: {
      copy: () => void copySelection(),
      ...(editing.hasEditableColumns ? { clearCells: () => editing.clear() } : {}),
      ...(editing.hasEditableColumns && props.fillHandle ? { fillDown } : {}),
      selectAll: () => table.selectAllCells(),
      toggleRowSelection: () => {
        // Space on a column header lifts the column. The focused cell, and its row, are somewhere else.
        if (document.activeElement?.closest('[role="columnheader"]')) return;
        const f = table.getFocusedCell();
        if (!f) return;
        // Space on an editable checkbox cell flips the value instead.
        if (editing.isEditable(f.row, f.column.id) && editing.editorOf(f.column.id) === 'checkbox') {
          editing.toggle(f.row.id, f.column.id);
          return;
        }
        grid.selection.toggle(f.row.id, rows.findIndex((r) => r.id === f.row.id));
      },
      focusSearch: () => searchRef.current?.focus(),
      openFilter: () => {
        const id = getFocusedColumnId();
        if (id) setFilterOpenFor(id);
      },
      alignLeft: () => alignFocused('left'),
      alignCenter: () => alignFocused('center'),
      alignRight: () => alignFocused('right'),
      cyclePin: () => {
        const id = getFocusedColumnId();
        if (id) grid.actions.cyclePin(id);
      },
      toggleSidebar: () => {
        if (sidebarEnabled) grid.actions.toggleSidebar();
      },
      undo: () => grid.history.undo(),
      redo: () => grid.history.redo(),
      export: () => setExportMenuOpen(true),
      help: () => setShortcutsOpen(true),
      toggleExpand: () => {
        const f = table.getFocusedCell();
        if (!f) return;
        if (grid.isGroupRow(f.row)) toggleGroupRow(f.row);
        else if (props.treeData && f.row.getCanExpand()) f.row.toggleExpanded();
        else if (props.renderDetail) setDetail(detailTable, f.row, !f.row.getIsExpanded(), detailModeOf(props), detailToggleOf(props));
      },
    },
  });

  /** Header drop: onto the group panel groups by the column where it lands among the chips, otherwise reorders. */
  const onHeaderDrop = useCallback(
    (activeId: string, overId: string, dropRect?: DropRect | null) => {
      if (overId === GROUP_PANEL_ID) {
        const grouping = grid.config.grouping ?? [];
        const isLeaf = (grid.columnIndex.get(activeId)?.children.length ?? 0) === 0;
        if (!isLeaf || grouping.includes(activeId)) return false;
        // This grid's panel comes before any nested grid's in the DOM; its chips are its direct children.
        const panel = rootRef.current?.querySelector('[data-dg-group-panel]');
        const chips = [...(panel?.querySelectorAll(':scope > [data-dg-group-chip]') ?? [])].map((c) => c.getBoundingClientRect());
        const at = dropRect
          ? groupInsertIndex(chips, { x: dropRect.left + dropRect.width / 2, y: dropRect.top + dropRect.height / 2 }, isRtl)
          : grouping.length;
        grid.actions.setGrouping([...grouping.slice(0, at), activeId, ...grouping.slice(at)]);
        return true;
      }
      return grid.actions.moveColumn(activeId, overId);
    },
    [grid, isRtl],
  );

  /* ------------------------------ ref API -------------------------------- */

  useImperativeHandle(
    ref,
    (): DataGridRef<TData> => ({
      getConfig: () => grid.config,
      setConfig: (c) => grid.configApi.setConfig(c, 'api'),
      resetConfig: () => grid.configApi.reset(),
      exportConfig: () => JSON.stringify(grid.config, null, 2),
      importConfig: (json) => {
        const parsed = parseConfig(json);
        if (parsed && typeof parsed === 'object') grid.configApi.setConfig(parsed as Record<string, never>, 'import');
      },
      undo: () => grid.history.undo(),
      redo: () => grid.history.redo(),
      canUndo: () => editing.canUndoNow(),
      canRedo: () => editing.canRedoNow(),
      getSelectedRows: grid.selection.selectedRows,
      getSelectionState: () => grid.selection.state,
      clearSelection: grid.selection.clear,
      selectAll: (options) =>
        options?.acrossPages
          ? grid.selection.selectAllAcrossPages()
          : grid.selection.setRows(grid.allRowIds, true),
      exportData,
      copySelection: () => copySelection(),
      autosizeColumns: autosize,
      sizeColumnsToFit,
      setSearch: (text) => grid.actions.setGlobalFilter(text),
      openSidebar: (tab) => {
        if (!sidebarEnabled) return;
        sidebarOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        if (tab) setSidebarTab(tab);
        grid.actions.toggleSidebar(true);
      },
      closeSidebar: () => grid.actions.toggleSidebar(false),
      openShortcuts: () => setShortcutsOpen(true),
      views: liveViews,
      setPagination: (next) => grid.pagination?.setPagination(next),
      scrollToRow: (index) => rowVirtualizer.scrollToIndex(index, { align: 'start' }),
      refresh: data.refresh,
      focus: () => scrollRef.current?.focus(),
      expandAll: () => {
        if (grid.tree) grid.tree.expandAll();
        else if (grid.grouped) table.toggleAllRowsExpanded(true);
        else if (props.renderDetail) setAllDetails(detailTable, true, detailModeOf(props), detailToggleOf(props));
      },
      collapseAll: () => {
        if (grid.tree) grid.tree.collapseAll();
        else if (grid.grouped) table.toggleAllRowsExpanded(false);
        else if (props.renderDetail) setAllDetails(detailTable, false, detailModeOf(props), detailToggleOf(props));
      },
      setDetailExpanded: (rowId, expanded) => {
        const row = grid.table.getCoreRowModel().rowsById[rowId];
        if (row && props.renderDetail && !grid.tree) setDetail(detailTable, row, expanded, detailModeOf(props), detailToggleOf(props));
      },
      startEditing: (rowId, columnId) => {
        const row = grid.table.getPrePaginatedRowModel().rowsById[rowId];
        if (!row || !editing.isEditable(row, columnId)) return;
        table.setFocusedCell(rowId, columnId);
        editing.start(rowId, columnId);
      },
      stopEditing: (options) => editing.stop(options),
    }),
    [grid, rows, exportData, copySelection, autosize, sizeColumnsToFit, rowVirtualizer, data.refresh, sidebarEnabled],
  );

  /* ------------------------- apply default view -------------------------- */

  const defaultApplied = useRef(false);
  useEffect(() => {
    if (defaultApplied.current || !grid.configApi.hydrated) return;
    const { defaultViewId, activeViewId } = grid.views.state;
    if (defaultViewId && !activeViewId) {
      defaultApplied.current = true;
      grid.views.apply(defaultViewId);
    }
  }, [grid.configApi.hydrated, grid.views]);

  /* -------------------------------- render ------------------------------- */

  const ctx: GridUiContextValue<TData> = {
    grid,
    rootRef,
    props,
    scrollRef,
    searchRef,
    portal,
    layout,
    rowVirtualizer,
    columnVirtualizer,
    dynamicRowHeight: !!props.dynamicRowHeight || !!props.renderDetail,
    headerRowCount,
    classNames,
    rowHeight,
    headerHeight,
    isRtl,
    floatingFilters,
    filterOpenFor,
    setFilterOpenFor,
    autosize,
    sizeColumnsToFit,
    focusCell,
    moveRowEditor,
    copyRange: copySelection,
    openCellMenu: setCellMenu,
    fill,
    rowDrag,
    exportData,
    exportProgress,
    cancelExport: () => exportAbort.current?.abort(),
    exportMenuOpen,
    setExportMenuOpen,
    openShortcuts: () => setShortcutsOpen(true),
    formatHotkey,
    ...(props.getFilterOptions ? { getFilterOptions: props.getFilterOptions } : {}),
    ...(props.getContextMenuItems ? { getContextMenuItems: props.getContextMenuItems } : {}),
    ...(props.onRenderError ? { onRenderError: props.onRenderError } : {}),
  };

  const showSidebar = sidebarEnabled && !!config.sidebarOpen;
  const sidebarLeft = sidebar?.position === 'left';
  const isInitialLoading = data.status === 'loading' && rows.length === 0;
  // Client rows are all here, so count the ones left by search and filters: there `totalCount` is every row.
  const dataRowCount = grid.pagination?.rowCount ?? (grid.tree || grid.serverGroups || !data.isServer ? rows.length : (data.totalCount ?? rows.length));
  const isEmpty = !isInitialLoading && rows.length === 0 && data.status !== 'error';
  const sel = grid.selection.state;
  const loadedSelected = rows.length > 0 && rows.every((r) => grid.selection.isSelected(r.id));
  const moreThanLoaded = data.hasNextPage || (data.totalCount !== undefined && data.totalCount > rows.length);

  const defaultToolbar = showToolbar ? (
    <Toolbar controls={props.toolbarControls} viewsEnabled={!!props.storage || !!props.views?.length || sidebarTabs.includes('views')} />
  ) : null;

  return (
    <LocaleProvider locale={props.locale}>
      <GridUiContext.Provider value={ctx as unknown as GridUiContextValue}>
        <div
          ref={rootRef}
          dir={props.dir}
          data-dg-mode={colorMode}
          data-dg-theme={theme.name}
          data-dg-density={density}
          className={`dg-root relative flex flex-col overflow-hidden border border-dg-border ${classNames.root ?? ''}`}
          // border-box: the root has a border, and an app without a CSS reset would make '100%' overflow by 2px.
          style={{ ...(cssVars as CSSProperties), height, width, boxSizing: 'border-box' }}
        >
          {props.toolbar ? props.toolbar(defaultToolbar) : defaultToolbar}
          <ColumnDndContext axis={props.showGroupPanel && grid.groupingEnabled ? 'free' : 'horizontal'} onMove={onHeaderDrop} getLabel={grid.getLabel} container={portal}>
          {props.showGroupPanel && grid.groupingEnabled ? <GroupPanel /> : null}
          <FilterChips />
          {sel.mode === 'some' && checkboxSelection && selectionMode === 'multiple' && loadedSelected && moreThanLoaded ? (
            <div role="status" className="flex items-center justify-center gap-2 border-b border-dg-border bg-dg-selected px-2 py-1 text-xs">
              <span>{locale.rowsSelected(sel.selectedIds.length)}</span>
              <button type="button" className="font-semibold text-dg-accent underline" onClick={grid.selection.selectAllAcrossPages}>
                {locale.selectAllAcrossPages(data.totalCount)}
              </button>
            </div>
          ) : null}
          {sel.mode === 'all' ? (
            <div role="status" className="flex items-center justify-center gap-2 border-b border-dg-border bg-dg-selected px-2 py-1 text-xs">
              <span>{locale.allRowsSelected(grid.selection.count)}</span>
              <button type="button" className="font-semibold text-dg-accent underline" onClick={grid.selection.clear}>
                {locale.clearSelection}
              </button>
            </div>
          ) : null}
          <div className="flex min-h-0 flex-1">
            {sidebarEnabled && sidebarLeft ? <ColumnsSidebar options={sidebar ?? {}} tabs={sidebarTabs} open={showSidebar} tab={sidebarTab} onTabChange={setSidebarTab} returnFocus={() => (sidebarOpener.current?.isConnected ? sidebarOpener.current : scrollRef.current)} /> : null}
            <div
              ref={scrollRef}
              role={grid.tree || grid.grouped ? 'treegrid' : 'grid'}
              tabIndex={focusedKey ? -1 : 0}
              aria-label={props['aria-label'] ?? locale.grid}
              aria-rowcount={headerRowCount + pinnedTopCount + dataRowCount + pinnedBottomCount}
              aria-colcount={layout.displayColumns.length}
              aria-multiselectable={selectionMode === 'multiple' || undefined}
              aria-busy={data.isFetching || undefined}
              onFocus={(e) => {
                if (e.target === e.currentTarget && !table.getFocusedCell()) {
                  const r = rows[0];
                  const c = navColumns[0];
                  if (r && c) {
                    keyboardNav.current = true;
                    table.setFocusedCell(r.id, c.id);
                  }
                }
              }}
              className="relative min-w-0 flex-1 overflow-auto outline-none"
              // With fitColumns, always keep the vertical scrollbar's room: the fit follows this element's width, and a
              // scrollbar coming and going changes it. When rows and columns both only just overflow, each scrollbar
              // makes the other appear and disappear, and the columns would refit every frame (the grid blinks).
              style={fitColumns ? { overflowAnchor: 'none', scrollbarGutter: 'stable' } : { overflowAnchor: 'none' }}
            >
              {pinnedTopCount ? (
                // One sticky block, so the pinned rows sit right under the header whatever its height.
                <div data-dg-sticky="top" className="sticky top-0 z-30">
                  <Header />
                  <PinnedRows side="top" rowIndexStart={headerRowCount + 1} />
                </div>
              ) : (
                <Header />
              )}
              {isInitialLoading ? (
                props.loadingState ? <Loading>{props.loadingState}</Loading> : (
                  <div aria-busy="true" className="relative" style={{ height: rowHeight * 8 }}>
                    {Array.from({ length: 8 }, (_, i) => (
                      <SkeletonPlaceholder key={i} top={i * rowHeight} height={rowHeight} width={layout.totalWidth} columns={layout.displayColumns.slice(0, 12)} />
                    ))}
                  </div>
                )
              ) : data.status === 'error' && rows.length === 0 ? (
                <ErrorState error={data.error} retry={data.retry} {...(props.errorState ? { render: props.errorState } : {})} />
              ) : isEmpty ? (
                <Empty>{props.emptyState}</Empty>
              ) : (
                <VirtualBody threshold={loadMoreThreshold} />
              )}
              {data.status === 'error' && rows.length > 0 ? (
                <ErrorState error={data.error} retry={data.retry} {...(props.errorState ? { render: props.errorState } : {})} />
              ) : null}
              {pinnedBottomCount ? (
                <div data-dg-sticky="bottom" className="sticky bottom-0 z-20">
                  <PinnedRows side="bottom" rowIndexStart={headerRowCount + pinnedTopCount + dataRowCount + 1} />
                  {props.showFooterTotals ? <FooterTotals /> : null}
                </div>
              ) : props.showFooterTotals ? (
                <FooterTotals />
              ) : null}
            </div>
            {sidebarEnabled && !sidebarLeft ? <ColumnsSidebar options={sidebar ?? {}} tabs={sidebarTabs} open={showSidebar} tab={sidebarTab} onTabChange={setSidebarTab} returnFocus={() => (sidebarOpener.current?.isConnected ? sidebarOpener.current : scrollRef.current)} /> : null}
          </div>
          </ColumnDndContext>
          <Pager />
          <div className="flex items-center justify-between border-t border-dg-border px-2 py-1 text-xs text-dg-muted" aria-live="polite">
            <span>
              {grid.pagination
                ? locale.rowsCount(grid.pagination.rowCount ?? rows.length, undefined)
                : footerCount(grid.tree, rows.length, data.totalCount, locale)}
            </span>
            {props.showSelectionSummary ? <SelectionSummary /> : null}
            <span>
              {data.status === 'loadingMore' ? locale.loadingMore : null}
              {grid.selection.count ? ` ${locale.rowsSelected(grid.selection.count)}` : null}
            </span>
          </div>
          {editing.hasEditableColumns || props.rowDrag ? <Announcer ref={announcerRef} /> : null}
          <div ref={setPortal} />
          <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
          {cellMenu ? <CellMenu target={cellMenu} onClose={() => setCellMenu(null)} /> : null}
          {props.rowDrag ? <RowDragPreview /> : null}
        </div>
      </GridUiContext.Provider>
    </LocaleProvider>
  );
}

function SkeletonPlaceholder<TData extends RowData>({
  top,
  height,
  width,
  columns,
}: {
  top: number;
  height: number;
  width: number;
  columns: GridColumn<TData>[];
}) {
  return (
    <div className="absolute start-0 flex items-center border-b border-dg-border" style={{ top, height, width }}>
      {columns.map((c) => (
        <div key={c.id} className="dg-cell shrink-0" style={{ width: c.getSize() }}>
          <div className="dg-skeleton h-3 w-3/4 rounded" />
        </div>
      ))}
    </div>
  );
}

/**
 * The data grid component.
 *
 * @example
 * <DataGrid columns={columns} data={rows} getRowId={(r) => r.id} />
 */
export const DataGrid = forwardRef(DataGridInner) as <TData extends RowData>(
  props: DataGridProps<TData> & { ref?: Ref<DataGridRef<TData>> },
) => ReactElement;

export { getLeafIds };

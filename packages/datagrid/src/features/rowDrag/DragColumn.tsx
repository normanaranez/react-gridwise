'use client';
import type { CellContext, RowData } from '@tanstack/react-table';
import type { GridFeatures } from '../../core/features';
import type { GridColumnDef } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { DRAG_COLUMN_ID } from '../../core/columns';
import { IconGrip } from '../../components/Icons';

function DragHandle<TData extends RowData>({ ctx }: { ctx: CellContext<GridFeatures, TData, unknown> }) {
  const ui = useGridUi<TData>();
  const { grid, rowDrag } = ui;
  const row = ctx.row;
  if (!rowDrag.canDrag(row)) return null;
  // Roving: only the focused row's grip is a tab stop (Shift+Tab from its cell).
  const focusedRow = grid.table.getFocusedCell()?.row.id;
  return (
    <button
      type="button"
      data-dg-drag-handle=""
      aria-label={grid.locale.rowDragHandle}
      aria-disabled={rowDrag.disabled || undefined}
      tabIndex={focusedRow === row.id ? 0 : -1}
      onMouseDown={(e) => rowDrag.onHandleMouseDown(row, e)}
      onKeyDown={(e) => rowDrag.onHandleKeyDown(row, e)}
      onClick={(e) => e.stopPropagation()}
      className={`dg-drag-handle flex size-6 items-center justify-center rounded text-dg-muted ${rowDrag.disabled ? 'cursor-not-allowed opacity-40' : 'cursor-grab hover:text-dg-text'} ${ui.classNames.rowDragHandle ?? ''}`}
    >
      <IconGrip aria-hidden className="size-3.5" />
    </button>
  );
}

// Screen readers need a column name; the grip's own label says what the column is for.
function DragHeader() {
  const { grid } = useGridUi();
  return <span className="dg-sr">{grid.locale.rowDragHandle}</span>;
}

/** The grip column (`rowDrag`), pinned to the start edge. */
export function createDragColumn<TData extends RowData>(): GridColumnDef<TData> {
  return {
    id: DRAG_COLUMN_ID,
    size: 32,
    minSize: 32,
    maxSize: 32,
    enableSorting: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableResizing: false,
    enableHiding: false,
    enableCellSelection: false,
    header: () => <DragHeader />,
    cell: (ctx) => <DragHandle ctx={ctx} />,
    meta: { label: 'Drag', align: 'center', headerAlign: 'center', exportable: false, movable: false },
  } as GridColumnDef<TData>;
}

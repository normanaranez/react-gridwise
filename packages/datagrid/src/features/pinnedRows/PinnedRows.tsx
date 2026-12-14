'use client';
import { flexRender, tableFeatures, useTable, type ColumnDef, type RowData } from '@tanstack/react-table';
import type { GridColumn } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { formatValue } from '../../core/format';
import { isSystemColumn } from '../../core/columns';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
// Pinned rows only need cells: no sorting, filtering or other features.
const pinnedFeatures = tableFeatures({});

/**
 * `pinnedTopRows` and `pinnedBottomRows`. They render from their own core-only table over the same column definitions,
 * so custom `cell` renderers get a real cell context, and the data rows' sorting, filters, selection and export never
 * see them. They carry `data-pinned` and no `data-row-id`, so row lookups by id can't confuse them with data rows.
 */
export function PinnedRows<TData extends RowData>({ side, rowIndexStart }: { side: 'top' | 'bottom'; rowIndexStart: number }) {
  const ui = useGridUi<TData>();
  const { grid, layout, rowHeight, props } = ui;
  const top = props.pinnedTopRows ?? [];
  const bottom = props.pinnedBottomRows ?? [];
  const table = useTable({
    features: pinnedFeatures,
    columns: props.columns as ColumnDef<typeof pinnedFeatures, TData>[],
    data: side === 'top' ? top : bottom,
    getRowId: (_row: TData, index: number) => String(index),
  });
  const rows = table.getRowModel().rows;
  if (!rows.length) return null;

  return (
    <div role="rowgroup" className={side === 'bottom' ? 'border-t-2 border-dg-border' : 'border-b-2 border-dg-border'} style={{ width: layout.totalWidth }}>
      {rows.map((row, i) => {
        const cells = new Map(row.getAllCells().map((c) => [c.column.id, c]));
        const cell = (c: GridColumn<TData>) => {
          const pc = isSystemColumn(c.id) ? undefined : cells.get(c.id);
          const hasRenderer = (grid.getColumnInfo(c.id)?.def as { cell?: unknown } | undefined)?.cell !== undefined;
          const content = !pc
            ? null
            : hasRenderer
              ? flexRender(pc.column.columnDef.cell, pc.getContext())
              : formatValue(pc.getValue(), row.original, c.columnDef.meta, grid.locale.code);
          return (
            <div
              key={c.id}
              role="gridcell"
              data-col-id={c.id}
              className={`dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border ${justify[grid.actions.getAlign(c.id).align]}`}
              style={{ width: c.getSize(), height: rowHeight }}
            >
              <div className="dg-cell-content min-w-0 truncate">{content}</div>
            </div>
          );
        };
        return (
          <div
            key={`pinned-${side}:${row.id}`}
            role="row"
            aria-rowindex={rowIndexStart + i}
            data-pinned={side}
            className={`flex bg-dg-header ${ui.classNames.pinnedRow ?? ''}`}
          >
            {layout.start.length ? (
              <div className="dg-pinned-start sticky start-0 z-10 flex bg-dg-header" style={{ width: layout.startWidth }}>
                {layout.start.map(cell)}
              </div>
            ) : null}
            <div className="flex" style={{ width: layout.centerWidth }}>
              <div aria-hidden className="shrink-0" style={{ width: layout.centerOffset }} />
              {layout.visibleCenter.map(cell)}
            </div>
            {layout.end.length ? (
              <div className="dg-pinned-end sticky end-0 z-10 flex bg-dg-header" style={{ width: layout.endWidth }}>
                {layout.end.map(cell)}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

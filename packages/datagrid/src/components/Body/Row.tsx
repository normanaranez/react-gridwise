'use client';
import type { MouseEvent, ReactNode } from 'react';
import type { RowData } from '@tanstack/react-table';
import type { GridColumn, GridRow } from '../../types';
import { useGridUi } from '../GridContext';
import { Cell } from './Cell';
import { cellBgColor } from '@gridwise/core';
import type { EditingInternal } from '../../features/editing/useCellEditing';

export interface RowProps<TData extends RowData> {
  row: GridRow<TData>;
  index: number;
  start: number;
  selected: boolean;
  /** Extra content rendered under the cells (master-detail). */
  detail?: ReactNode;
  /** Replaces the cells (group rows). */
  children?: ReactNode;
}

function RegionCells<TData extends RowData>({ row, columns }: { row: GridRow<TData>; columns: GridColumn<TData>[] }) {
  const { grid, layout, dynamicRowHeight, rowHeight, fill } = useGridUi<TData>();
  const edit = grid.editing as EditingInternal<TData>;
  const editsOn = edit.hasEditableColumns;
  const active = edit.active;
  return (
    <>
      {columns.map((column) => {
        const cell = row.getAllCellsByColumnId()[column.id];
        if (!cell) return null;
        const selected = cell.getIsSelected();
        return (
          <Cell
            key={cell.id}
            cell={cell}
            align={grid.actions.getAlign(column.id).align}
            ariaColIndex={layout.ariaColIndex.get(column.id)}
            selected={selected}
            focused={cell.getIsFocused()}
            edges={selected ? cell.getSelectionEdges() : null}
            rowHeight={dynamicRowHeight ? rowHeight : undefined}
            width={column.getSize()}
            bg={cellBgColor(cell.getValue(), row.original, column.columnDef.meta)}
            {...(fill.corner?.rowId === row.id && fill.corner.columnId === column.id ? { fillCorner: true } : {})}
            {...(fill.dragging && fill.isPreview(row.id, column.id) ? { fillPreview: true } : {})}
            {...(editsOn
              ? {
                  editable: edit.isEditable(row, column.id),
                  editing: edit.hasDraft(row.id, column.id),
                  editorActive: active?.rowId === row.id && active.columnId === column.id,
                  editStatus: edit.getStatus(row.id, column.id),
                  editError: edit.getError(row.id, column.id),
                }
              : {})}
          />
        );
      })}
    </>
  );
}

export function Row<TData extends RowData>({ row, index, start, selected, detail, children }: RowProps<TData>) {
  const ui = useGridUi<TData>();
  const { grid, layout, rowVirtualizer, dynamicRowHeight, rowHeight, headerRowCount } = ui;
  const options = ui.props;

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if (options.selectionMode && options.selectionMode !== 'none' && !options.checkboxSelection) {
      grid.selection.handleRowClick(row.id, index, e);
    }
    options.onRowClick?.(row, e);
  };

  return (
    <div
      role="row"
      aria-rowindex={headerRowCount + (ui.props.pinnedTopRows?.length ?? 0) + pageOffset(grid) + index + 1}
      aria-level={grid.tree || grid.grouped ? row.depth + 1 : undefined}
      aria-selected={options.selectionMode && options.selectionMode !== 'none' ? selected : undefined}
      // Rows may only be aria-expanded in a treegrid; master-detail puts it on the expand button.
      aria-expanded={(grid.tree || grid.grouped) && row.getCanExpand() ? row.getIsExpanded() : undefined}
      aria-busy={(grid.editing as EditingInternal<TData>).isRowSaving(row.id) || undefined}
      data-index={index}
      data-row-id={row.id}
      data-dragging={ui.rowDrag.state?.rowId === row.id || undefined}
      data-drop={ui.rowDrag.state?.target?.rowId === row.id ? ui.rowDrag.state.target.position : undefined}
      ref={dynamicRowHeight || detail ? rowVirtualizer.measureElement : undefined}
      onClick={onClick}
      onDoubleClick={(e) => options.onRowDoubleClick?.(row, e)}
      className={`dg-row absolute start-0 top-0 flex flex-col ${ui.classNames.row ?? ''}`}
      style={{
        // The editing row stays above its neighbours, so an error message under a cell isn't covered.
        zIndex: grid.editing.active?.rowId === row.id ? 30 : undefined,
        transform: `translateY(${start}px)`,
        width: layout.totalWidth,
        height: dynamicRowHeight || detail ? undefined : rowHeight,
      }}
    >
      <div className="flex" style={{ minHeight: rowHeight, height: dynamicRowHeight ? undefined : rowHeight }}>
        {children ?? (
          <>
            {layout.start.length ? (
              <div className="dg-pinned-start sticky start-0 z-10 flex bg-dg-bg" style={{ width: layout.startWidth }}>
                <RegionCells row={row} columns={layout.start} />
              </div>
            ) : null}
            <div className="flex bg-dg-bg" style={{ width: layout.centerWidth }}>
              <div aria-hidden className="shrink-0" style={{ width: layout.centerOffset }} />
              <RegionCells row={row} columns={layout.visibleCenter} />
            </div>
            {layout.end.length ? (
              <div className="dg-pinned-end sticky end-0 z-10 flex bg-dg-bg" style={{ width: layout.endWidth }}>
                <RegionCells row={row} columns={layout.end} />
              </div>
            ) : null}
          </>
        )}
      </div>
      {detail}
    </div>
  );
}

/** Rows before the current page, so `aria-rowindex` is a row's place in the whole list. */
export function pageOffset(grid: { pagination: { pageIndex: number; pageSize: number } | null }): number {
  return grid.pagination ? grid.pagination.pageIndex * grid.pagination.pageSize : 0;
}

export function SkeletonRow({ start, index }: { start: number; index: number }) {
  const { layout, rowHeight, headerRowCount, props, grid } = useGridUi();
  return (
    <div
      role="row"
      aria-rowindex={headerRowCount + (props.pinnedTopRows?.length ?? 0) + pageOffset(grid) + index + 1}
      aria-busy="true"
      className="absolute start-0 top-0 flex items-center border-b border-dg-border"
      style={{ transform: `translateY(${start}px)`, width: layout.totalWidth, height: rowHeight }}
    >
      {layout.displayColumns.slice(0, 12).map((c) => (
        <div key={c.id} className="dg-cell shrink-0" style={{ width: c.getSize() }}>
          <div className="dg-skeleton h-3 w-3/4 rounded" />
        </div>
      ))}
    </div>
  );
}

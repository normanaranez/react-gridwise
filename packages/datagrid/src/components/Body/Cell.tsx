'use client';
import { memo, type CSSProperties, type MouseEvent } from 'react';
import { FlexRender, type RowData } from '@tanstack/react-table';
import type { GridCell } from '../../types';
import { useGridUi } from '../GridContext';
import { CellErrorBoundary } from './CellErrorBoundary';
import { formatValue } from '../../core/format';
import { isSystemColumn } from '../../core/columns';
import { CellEditor } from '../../features/editing/CellEditor';
import type { EditingInternal } from '../../features/editing/useCellEditing';

const justify = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const;
const textAlign = { left: 'text-start', center: 'text-center', right: 'text-end' } as const;

export interface CellProps<TData extends RowData> {
  cell: GridCell<TData>;
  /** Alignment comes in as a prop so the cell re-renders only when it changes. */
  align: 'left' | 'center' | 'right';
  ariaColIndex: number | undefined;
  selected: boolean;
  focused: boolean;
  edges: { top: boolean; bottom: boolean; left: boolean; right: boolean } | null;
  rowHeight: number | undefined;
  /** Width as a prop so memoized cells update on resize. */
  width: number;
  /** `meta.cellBgColor` resolved for this cell, as a prop so it updates with the value. */
  bg?: string | undefined;
  /** Editing state as props, so only the affected cells re-render. */
  editable?: boolean;
  /** An editor is open in this cell; `editorActive` when it should hold focus. */
  editing?: boolean;
  editorActive?: boolean;
  editStatus?: 'saving' | 'saved' | undefined;
  editError?: string | undefined;
  /** This cell shows the fill handle. */
  fillCorner?: boolean;
  /** A fill drag would write into this cell. */
  fillPreview?: boolean;
}

function CellInner<TData extends RowData>({
  cell,
  align,
  ariaColIndex,
  selected,
  focused,
  edges,
  rowHeight,
  width,
  bg,
  editable,
  editing,
  editorActive,
  editStatus,
  editError,
  fillCorner,
  fillPreview,
}: CellProps<TData>) {
  const ui = useGridUi<TData>();
  const { grid } = ui;
  const column = cell.column;
  const info = grid.getColumnInfo(column.id);
  const hasRenderer = isSystemColumn(column.id) || (info?.def as { cell?: unknown } | undefined)?.cell !== undefined;
  const value = cell.getValue();
  const edit = grid.editing as EditingInternal<TData>;
  const editor = editable ? edit.editorOf(column.id) : undefined;
  const checkbox = editor === 'checkbox' && !hasRenderer;

  const content = editing && editor && editor !== 'checkbox' ? (
    <CellEditor row={cell.row} columnId={column.id} meta={info?.meta ?? {}} editor={editor} active={!!editorActive} />
  ) : checkbox ? (
    <input
      type="checkbox"
      tabIndex={-1}
      className="cursor-pointer accent-dg-accent"
      aria-label={grid.locale.editCell(grid.getLabel(column.id))}
      checked={!!(editing ? edit.getDraft(cell.row.id, column.id) : value)}
      onChange={() => edit.toggle(cell.row.id, column.id)}
      onMouseDown={(e) => e.stopPropagation()}
    />
  ) : hasRenderer ? (
    <CellErrorBoundary
      resetKey={value}
      onError={(error) => ui.onRenderError?.(error, { rowId: cell.row.id, columnId: column.id })}
      fallback={
        <span className="text-dg-danger" role="img" aria-label={grid.locale.renderError} title={grid.locale.renderError}>
          ⚠ {grid.locale.renderError}
        </span>
      }
    >
      <FlexRender cell={cell} />
    </CellErrorBoundary>
  ) : (
    formatValue(value, cell.row.original, column.columnDef.meta, grid.locale.code)
  );

  const onMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || isSystemColumn(column.id)) return;
    cell.getSelectionStartHandler()(e);
  };

  return (
    <div
      role="gridcell"
      aria-colindex={ariaColIndex}
      aria-selected={selected || undefined}
      data-col-id={column.id}
      data-range={selected || undefined}
      data-focused={focused || undefined}
      data-edge-top={edges?.top || undefined}
      data-edge-bottom={edges?.bottom || undefined}
      data-edge-start={edges?.left || undefined}
      data-edge-end={edges?.right || undefined}
      tabIndex={focused ? 0 : -1}
      data-editing={(editing && editor !== 'checkbox') || undefined}
      data-edit-status={editStatus === 'saving' ? 'saving' : undefined}
      data-edit-error={editError ? true : undefined}
      data-fill={fillPreview || undefined}
      data-bg={bg ? true : undefined}
      aria-busy={editStatus === 'saving' || undefined}
      aria-invalid={editError && !editing ? true : undefined}
      onMouseDown={editing ? undefined : onMouseDown}
      onDoubleClick={
        editable && !checkbox && !editing
          ? // A checkbox column with its own cell renderer has no checkbox to click: double-click toggles it.
            () => (editor === 'checkbox' && edit.mode === 'cell' ? edit.toggle(cell.row.id, column.id) : edit.start(cell.row.id, column.id))
          : undefined
      }
      onMouseEnter={(e) => {
        if (ui.fill.dragging) ui.fill.over(cell.row.id, column.id);
        else if (grid.table._isSelectingCells) cell.getSelectionExtendHandler()(e);
      }}
      onClick={(e) => ui.props.onCellClick?.({ row: cell.row, columnId: column.id, value, event: e })}
      onContextMenu={(e) => {
        if (ui.props.onCellContextMenu) {
          e.preventDefault();
          ui.props.onCellContextMenu({ row: cell.row, columnId: column.id, value, event: e });
        }
        if (ui.props.cellContextMenu && !isSystemColumn(column.id)) {
          e.preventDefault();
          // Outside the selected range, the menu is about this cell: make it the focused one.
          if (!selected) grid.table.setFocusedCell(cell.row.id, column.id);
          ui.openCellMenu({ rowId: cell.row.id, columnId: column.id, anchor: e.currentTarget });
        }
      }}
      className={`dg-cell flex shrink-0 items-center overflow-hidden border-e border-b border-dg-border ${justify[align]}${fillCorner ? ' relative' : ''} ${ui.classNames.cell ?? ''}`}
      // A variable, not background-color, so the stylesheet can still paint hover, selection and ranges over it.
      style={bg ? ({ width, minHeight: rowHeight, '--dg-cell-bg': bg } as CSSProperties) : { width, minHeight: rowHeight }}
    >
      {editing && editor !== 'checkbox' ? (
        content
      ) : (
        <div className={`dg-cell-content min-w-0 truncate ${textAlign[align]}`}>{content}</div>
      )}
      {fillCorner ? (
        // Mouse only: the keyboard fills with Mod+D.
        <span
          aria-hidden
          data-dg-fill-handle=""
          onMouseDown={ui.fill.start}
          className={`dg-fill-handle absolute end-0 bottom-0 z-10 size-[7px] cursor-crosshair border border-dg-bg bg-dg-accent ${ui.classNames.fillHandle ?? ''}`}
        />
      ) : null}
      {editError && !editing ? (
        <span className="ms-1 shrink-0 text-dg-danger" role="img" aria-label={editError} title={editError}>
          ⚠
        </span>
      ) : null}
    </div>
  );
}

export const Cell = memo(CellInner) as typeof CellInner;

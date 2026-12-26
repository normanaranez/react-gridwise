'use client';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import type { ReactTable, RowData } from '@tanstack/react-table';
import type { GridFeatures } from '../../core/features';
import type { EditingInternal } from '../editing/useCellEditing';
import { fillTarget, type FillBounds } from '@gridwise/core';

export interface FillUi {
  /** The cell that shows the handle, or null (fill off, nothing focused, or editing). */
  corner: { rowId: string; columnId: string } | null;
  /** Whether the cell is in the block a drag would fill (outlined while dragging). */
  isPreview: (rowId: string, columnId: string) => boolean;
  dragging: boolean;
  /** Mouse down on the handle. */
  start: (e: MouseEvent) => void;
  /** The pointer entered a cell while dragging. */
  over: (rowId: string, columnId: string) => void;
}

interface Drag {
  source: FillBounds;
  target: FillBounds | null;
}

const NONE: FillUi = { corner: null, isPreview: () => false, dragging: false, start: () => {}, over: () => {} };

export function useFillHandle<TData extends RowData>(table: ReactTable<GridFeatures, TData>, editing: EditingInternal<TData>, mode: boolean | 'series' | undefined): FillUi {
  const [drag, setDrag] = useState<Drag | null>(null);
  const on = !!mode && editing.hasEditableColumns && !editing.active;
  const ctx = on ? editing.getRangeContext() : undefined;
  const source: FillBounds | null =
    ctx?.bounds ??
    (ctx?.focused
      ? { minRowIndex: ctx.focused.rowIndex, maxRowIndex: ctx.focused.rowIndex, minColumnIndex: ctx.focused.columnIndex, maxColumnIndex: ctx.focused.columnIndex }
      : null);
  const cornerRow = source && ctx?.rows[source.maxRowIndex];
  const cornerColumn = source && ctx?.columnIds[source.maxColumnIndex];

  const latest = useRef({ ctx, drag, editing, table, mode });
  latest.current = { ctx, drag, editing, table, mode };

  const preview = useMemo(() => {
    if (!drag?.target || !ctx) return null;
    const ids = (min: number, max: number, list: readonly { id: string }[] | readonly string[]) => {
      const set = new Set<string>();
      for (let i = min; i <= max; i++) {
        const item = list[i];
        if (item !== undefined) set.add(typeof item === 'string' ? item : item.id);
      }
      return set;
    };
    const { source: s, target: t } = drag;
    return {
      rows: ids(t.minRowIndex, t.maxRowIndex, ctx.rows),
      columns: ids(t.minColumnIndex, t.maxColumnIndex, ctx.columnIds),
      sourceRows: ids(s.minRowIndex, s.maxRowIndex, ctx.rows),
      sourceColumns: ids(s.minColumnIndex, s.maxColumnIndex, ctx.columnIds),
    };
  }, [drag, ctx]);

  // Rows by id, only while dragging: a pointer over a cell needs its position.
  const rowIndex = useMemo(() => (drag && ctx ? new Map(ctx.rows.map((r, i) => [r.id, i])) : null), [drag, ctx]);

  useEffect(() => {
    if (!drag) return;
    const finish = () => {
      const { drag: d, editing: edit, table: tbl, ctx: c, mode: m } = latest.current;
      setDrag(null);
      if (!d?.target || !c) return;
      const filled = edit.fill(d.source, d.target, m === 'series');
      const first = filled && c.rows[filled.minRowIndex];
      const last = filled && c.rows[filled.maxRowIndex];
      const firstColumn = filled && c.columnIds[filled.minColumnIndex];
      const lastColumn = filled && c.columnIds[filled.maxColumnIndex];
      if (first && last && firstColumn && lastColumn) {
        tbl.selectCellRange({ anchorRowId: first.id, anchorColumnId: firstColumn, focusRowId: last.id, focusColumnId: lastColumn });
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      // Cancelled: the mouse up that follows fills nothing.
      latest.current.drag = null;
      setDrag(null);
    };
    document.addEventListener('mouseup', finish);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mouseup', finish);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [drag !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!on && !drag) return NONE;
  return {
    corner: cornerRow && cornerColumn && !drag ? { rowId: cornerRow.id, columnId: cornerColumn } : null,
    isPreview: (rowId, columnId) =>
      !!preview && preview.rows.has(rowId) && preview.columns.has(columnId) && !(preview.sourceRows.has(rowId) && preview.sourceColumns.has(columnId)),
    dragging: !!drag,
    start: (e) => {
      if (e.button !== 0 || !source) return;
      // Not a range selection start, and no text selection while dragging.
      e.preventDefault();
      e.stopPropagation();
      setDrag({ source, target: null });
    },
    over: (rowId, columnId) => {
      const d = latest.current.drag;
      const r = rowIndex?.get(rowId);
      const c = ctx?.columnIds.indexOf(columnId) ?? -1;
      if (!d || r === undefined || c < 0) return;
      const target = fillTarget(d.source, { rowIndex: r, columnIndex: c });
      setDrag({ source: d.source, target });
    },
  };
}

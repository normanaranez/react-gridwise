'use client';
import { useEffect, useRef, useState } from 'react';
import { useDebouncedCallback } from '@tanstack/react-pacer';
import type { RowData } from '@tanstack/react-table';
import type { GridColumn } from '../../types';
import { useGridUi } from '../GridContext';
import { getFilterType } from '../../features/filter/ColumnFilter';
import { describeFilter } from '../../features/filter/FilterChips';
import { dateOpNeedsValue, isColumnFilterValue, type ColumnFilterValue } from '@gridwise/core';
import { isSystemColumn } from '../../core/columns';
import { IconFilter } from '../Icons';

function toText(v: ColumnFilterValue | undefined): string {
  if (!v) return '';
  if (v.kind === 'text') return v.value ?? '';
  if (v.kind === 'number') return v.value === undefined ? '' : String(v.value);
  if (v.kind === 'date') return (dateOpNeedsValue(v.op) && v.value) || '';
  return v.values.join(', ');
}

/** A compact filter input under each column header ("floating filter"). */
function FloatingFilter<TData extends RowData>({ column }: { column: GridColumn<TData> }) {
  const ui = useGridUi<TData>();
  const { grid } = ui;
  const type = getFilterType(column.columnDef.meta);
  const raw = grid.config.columnFilters.find((f) => f.id === column.id)?.value;
  const value = isColumnFilterValue(raw) ? raw : undefined;
  const [text, setText] = useState(toText(value));
  // The text of the last filter this input applied itself. In a big grid the user can type on
  // before the effect below runs for it, and resetting the text then would lose those letters.
  const applied = useRef(text);
  useEffect(() => {
    const next = toText(value);
    if (next === applied.current) return;
    applied.current = next;
    setText(next);
  }, [value]);

  // An input holds one condition: typing would erase the others.
  const several = value && value.kind !== 'set' && !!value.more?.length;
  const commit = useDebouncedCallback(
    (s: string) => {
      // Text typed before a filter with several conditions arrived would erase them.
      if (several) return;
      applied.current = s;
      if (type === 'number') {
        const n = s.trim() === '' ? undefined : Number(s);
        const op = value?.kind === 'number' ? value.op : 'equals';
        grid.actions.setColumnFilter(column.id, n === undefined ? undefined : { kind: 'number', op, value: n });
      } else if (type === 'date') {
        grid.actions.setColumnFilter(column.id, s ? { kind: 'date', op: value?.kind === 'date' && dateOpNeedsValue(value.op) ? value.op : 'on', value: s } : undefined);
      } else {
        grid.actions.setColumnFilter(column.id, s ? { kind: 'text', op: value?.kind === 'text' ? value.op : 'contains', value: s } : undefined);
      }
    },
    { wait: 250 },
  );

  const label = `${grid.locale.filter} ${grid.getLabel(column.id)}`;
  if (isSystemColumn(column.id) || !column.getCanFilter()) {
    return <div role="gridcell" className="h-full shrink-0 border-e border-b border-dg-border bg-dg-header" style={{ width: column.getSize() }} />;
  }
  return (
    <div
      role="gridcell"
      className={`flex h-full shrink-0 items-center gap-1 border-e border-b border-dg-border bg-dg-header px-1 ${ui.classNames.filterCell ?? ''}`}
      style={{ width: column.getSize() }}
    >
      {type === 'set' || several ? (
        <button
          type="button"
          className="flex h-6 w-full items-center gap-1 truncate rounded-dg border border-dg-input-border bg-dg-input px-1.5 text-start text-dg-muted"
          aria-label={label}
          onClick={() => ui.setFilterOpenFor(column.id)}
        >
          <IconFilter />
          <span className="truncate">{several ? describeFilter(value, grid.locale) : toText(value)}</span>
        </button>
      ) : (
        <input
          type={type === 'number' ? 'number' : type === 'date' ? 'date' : 'text'}
          aria-label={label}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            commit(e.target.value);
          }}
          onKeyDown={(e) => e.stopPropagation()}
          className="h-6 w-full min-w-0 rounded-dg border border-dg-input-border bg-dg-input px-1.5 text-dg-text outline-none focus-visible:border-dg-accent"
        />
      )}
    </div>
  );
}

export function FilterRow<TData extends RowData>() {
  const { layout, rowHeight, grid } = useGridUi<TData>();
  return (
    <div role="row" aria-rowindex={grid.table.getHeaderGroups().length + 1} className="flex" style={{ height: Math.max(32, rowHeight), width: layout.totalWidth }}>
      {layout.start.length ? (
        <div className="dg-pinned-start sticky start-0 z-20 flex" style={{ width: layout.startWidth }}>
          {layout.start.map((c) => <FloatingFilter key={c.id} column={c} />)}
        </div>
      ) : null}
      <div className="flex" style={{ width: layout.centerWidth }}>
        <div aria-hidden className="shrink-0" style={{ width: layout.centerOffset }} />
        {layout.visibleCenter.map((c) => <FloatingFilter key={c.id} column={c} />)}
      </div>
      {layout.end.length ? (
        <div className="dg-pinned-end sticky end-0 z-20 flex" style={{ width: layout.endWidth }}>
          {layout.end.map((c) => <FloatingFilter key={c.id} column={c} />)}
        </div>
      ) : null}
    </div>
  );
}

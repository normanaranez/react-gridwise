'use client';
import { useCallback, useMemo, useState } from 'react';
import type { RowData } from '@tanstack/react-table';
import type { FilterType, GridColumn, GridColumnMeta } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { useLocale } from '../i18n/LocaleProvider';
import { DateFilter } from './filters/DateFilter';
import { NumberFilter } from './filters/NumberFilter';
import { SetFilter } from './filters/SetFilter';
import { TextFilter } from './filters/TextFilter';
import {
  isColumnFilterValue,
  isFilterEmpty,
  stableStringify,
  type ColumnFilterValue,
  type DateFilterValue,
  type NumberFilterValue,
  type SetFilterValue,
  type TextFilterValue,
} from '@gridwise/core';

export function getFilterType(meta: GridColumnMeta | undefined): FilterType {
  if (meta?.filterType) return meta.filterType;
  if (meta?.dataType === 'number') return 'number';
  if (meta?.dataType === 'date') return 'date';
  return 'text';
}

/** What the grid stores for a filter, as a key; the same for no filter and an unfinished one. */
const filterKey = (v: ColumnFilterValue | undefined) => (isFilterEmpty(v) ? '' : stableStringify(v));

/**
 * The filter editor for one column, chosen by `meta.filterType`. The grid stores only finished filters, so the editor
 * keeps what the user entered (a condition without its value) as a draft. `active: false` (a collapsed sidebar
 * section) drops the draft.
 */
export function ColumnFilter<TData extends RowData>({ column, active = true }: { column: GridColumn<TData>; active?: boolean }) {
  const { grid, getFilterOptions } = useGridUi<TData>();
  const t = useLocale();
  const meta = column.columnDef.meta;
  const type = getFilterType(meta);
  const label = grid.getLabel(column.id);
  const raw = grid.config.columnFilters.find((f) => f.id === column.id)?.value;
  const value = isColumnFilterValue(raw) ? raw : undefined;
  const onChange = useCallback(
    (v: ColumnFilterValue | undefined) => grid.actions.setColumnFilter(column.id, v),
    [grid.actions, column.id],
  );

  const key = filterKey(value);
  const [seenKey, setSeenKey] = useState(key);
  const [draft, setDraft] = useState<{ value: ColumnFilterValue | undefined; sent: string } | null>(null);
  // Compared when the filter changes, not on every render: an app may apply its `config` prop later.
  if (seenKey !== key) {
    setSeenKey(key);
    if (draft && draft.sent !== key) setDraft(null);
  }
  if (!active && draft) setDraft(null);
  const shown = draft ? draft.value : value;
  const onEdit = (v: ColumnFilterValue | undefined) => {
    const sent = filterKey(v);
    // Compared with what was sent last: the app may not have applied it yet.
    if (sent !== (draft ? draft.sent : key)) onChange(v);
    setDraft({ value: v, sent });
  };

  // The other columns' filters and the search, as a key: an editor that stays open (the sidebar's Filters tab) asks
  // for options again when they change, even if the row count doesn't.
  const { columnFilters, globalFilter } = grid.config;
  const others = useMemo(() => columnFilters.filter((f) => f.id !== column.id), [columnFilters, column.id]);
  const contextKey = stableStringify([others, globalFilter]);
  const options = useMemo(() => {
    if (type !== 'set') return [];
    if (meta?.filterOptions) return [...meta.filterOptions];
    if (getFilterOptions && grid.data.isServer) {
      return (signal: AbortSignal) => getFilterOptions(column.id, { signal, columnFilters: others, globalFilter });
    }
    const values = new Set<string>();
    for (const key of column.getFacetedUniqueValues().keys()) values.add(key === null || key === undefined ? '' : String(key));
    return [...values].sort((a, b) => a.localeCompare(b, t.code));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, meta?.filterOptions, getFilterOptions, grid.data.isServer, column.id, grid.rows.length, contextKey]);

  return (
    <div className="flex w-64 flex-col gap-2 p-2">
      {type === 'text' ? (
        <TextFilter value={shown?.kind === 'text' ? (shown as TextFilterValue) : undefined} onChange={onEdit} label={label} />
      ) : type === 'number' ? (
        <NumberFilter value={shown?.kind === 'number' ? (shown as NumberFilterValue) : undefined} onChange={onEdit} label={label} />
      ) : type === 'date' ? (
        <DateFilter value={shown?.kind === 'date' ? (shown as DateFilterValue) : undefined} onChange={onEdit} label={label} />
      ) : (
        <SetFilter
          value={value?.kind === 'set' ? (value as SetFilterValue) : undefined}
          onChange={onChange}
          label={label}
          options={options}
        />
      )}
      <div className="flex justify-end">
        <button
          type="button"
          className="rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover disabled:opacity-40"
          disabled={!value}
          onClick={() => {
            setDraft(null);
            onChange(undefined);
          }}
        >
          {t.clearFilter}
        </button>
      </div>
    </div>
  );
}

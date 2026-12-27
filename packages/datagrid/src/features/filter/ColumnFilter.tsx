'use client';
import { useCallback, useId, useMemo, useRef, useState } from 'react';
import type { RowData } from '@tanstack/react-table';
import type { FilterType, GridColumn, GridColumnMeta } from '../../types';
import { useGridUi } from '../../components/GridContext';
import { useLocale } from '../i18n/LocaleProvider';
import { DateFilter } from './filters/DateFilter';
import { NumberFilter } from './filters/NumberFilter';
import { SetFilter } from './filters/SetFilter';
import { TextFilter } from './filters/TextFilter';
import { joinConditions, splitConditions, type ConditionFilter } from './conditions';
import {
  isColumnFilterValue,
  isFilterEmpty,
  normalizeFilter,
  stableStringify,
  type ColumnFilterValue,
  type DateFilterValue,
  type FilterJoin,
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
const filterKey = (v: ColumnFilterValue | undefined) => stableStringify((v && normalizeFilter(v)) ?? '');

const DEFAULT_CONDITION = {
  text: { kind: 'text', op: 'contains' },
  number: { kind: 'number', op: 'equals' },
  date: { kind: 'date', op: 'on' },
} as const satisfies Record<string, ConditionFilter>;

/**
 * The filter editor for one column, chosen by `meta.filterType`. The grid stores only finished filters, so the editor
 * keeps what the user entered (a condition without its value) as a draft. `active: false` (a collapsed sidebar
 * section) drops the draft. A filter with several conditions shows one block for each.
 */
export function ColumnFilter<TData extends RowData>({ column, active = true }: { column: GridColumn<TData>; active?: boolean }) {
  const { grid, props, getFilterOptions } = useGridUi<TData>();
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

  const rootRef = useRef<HTMLDivElement>(null);
  const radioName = useId();
  const conditions = shown && shown.kind === type && shown.kind !== 'set' ? splitConditions(shown) : [];
  const join: FilterJoin = shown && shown.kind !== 'set' && shown.join === 'or' ? 'or' : 'and';
  // An app's own filterFn doesn't know a second condition. A server and tree data don't use it.
  const customFn = column.columnDef.filterFn !== 'grid' && !grid.table.options.manualFiltering;
  const offered = props.filterConditions === 2 && !customFn && conditions.length === 1 && !isFilterEmpty(conditions[0]);
  const blocks: (ConditionFilter | undefined)[] = offered || !conditions.length ? [...conditions, undefined] : conditions;
  const setCondition = (index: number, v: ConditionFilter | undefined) =>
    onEdit(joinConditions(blocks.flatMap((c, i) => (i === index ? (v ?? []) : (c ?? []))), join));
  const setJoin = (next: FilterJoin) => {
    if (type !== 'set') onEdit(joinConditions(blocks.map((c) => c ?? DEFAULT_CONDITION[type]), next));
  };
  const removeCondition = (index: number) => {
    // Every block has one menu.
    rootRef.current?.querySelectorAll('select')[index - 1]?.focus();
    setCondition(index, undefined);
  };
  const editor = (value: ConditionFilter | undefined, index: number, name: string) => {
    const edit = (v: ConditionFilter | undefined) => setCondition(index, v);
    if (type === 'text') return <TextFilter value={value as TextFilterValue | undefined} onChange={edit} label={name} />;
    if (type === 'number') return <NumberFilter value={value as NumberFilterValue | undefined} onChange={edit} label={name} />;
    return <DateFilter value={value as DateFilterValue | undefined} onChange={edit} label={name} presets={index === 0} />;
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
    <div ref={rootRef} className="flex w-64 flex-col gap-2 p-2">
      {type === 'set' ? (
        <SetFilter
          value={value?.kind === 'set' ? (value as SetFilterValue) : undefined}
          onChange={onChange}
          label={label}
          options={options}
        />
      ) : (
        editor(blocks[0], 0, label)
      )}
      {type !== 'set' && blocks.length > 1 ? (
        <div role="radiogroup" aria-label={`${label} ${t.filterJoin}`} className="flex gap-2 text-xs">
          {(['and', 'or'] as const).map((j) => (
            <label key={j} className="flex items-center gap-1">
              <input type="radio" name={radioName} checked={join === j} onChange={() => setJoin(j)} />
              {j === 'and' ? t.filterAnd : t.filterOr}
            </label>
          ))}
        </div>
      ) : null}
      {type === 'set'
        ? null
        : blocks.slice(1).map((condition, i) => {
            const name = `${label} ${t.filterConditionNumber(i + 2)}`;
            return (
              <div key={i} role="group" aria-label={name} className="flex flex-col gap-2">
                {editor(condition, i + 1, name)}
                {condition ? (
                  <div className="flex justify-end">
                    <button type="button" className="rounded-dg px-2 py-1 text-xs text-dg-accent hover:bg-dg-hover" onClick={() => removeCondition(i + 1)}>
                      {t.filterRemoveCondition}
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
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

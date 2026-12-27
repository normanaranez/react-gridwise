'use client';
import { useMemo } from 'react';
import type { RowData } from '@tanstack/react-table';
import { selectionSummaryTexts, summarizeSelection, type SummaryColumn } from '@gridwise/core';
import { isSystemColumn } from '../../core/columns';
import { useGridUi } from '../../components/GridContext';

/** The average, count, minimum, maximum and sum of the selected cells (`showSelectionSummary`). */
export function SelectionSummary<TData extends RowData>() {
  const { grid } = useGridUi<TData>();
  const { table, locale } = grid;
  const bounds = table.getSelectedCellCount() > 1 ? table.getCellSelectionBounds() : null;
  const indexes = table.getCellSelectionColumnIndexes();
  const { rows } = table.getRowModel();
  const texts = useMemo(() => {
    if (!bounds) return [];
    const columns: (SummaryColumn | undefined)[] = [];
    for (const [id, index] of Object.entries(indexes)) columns[index] = isSystemColumn(id) ? undefined : table.getColumn(id);
    return selectionSummaryTexts(summarizeSelection(bounds, rows, columns), locale);
  }, [bounds, indexes, rows, table, locale]);
  if (!texts.length) return null;
  // Not live: it changes with every cell a range grows by.
  return (
    <span className="dg-selection-summary flex flex-wrap justify-end gap-x-4 px-2" style={{ marginInlineStart: 'auto' }} aria-live="off">
      {texts.map((text) => (
        <span key={text}>{text}</span>
      ))}
    </span>
  );
}

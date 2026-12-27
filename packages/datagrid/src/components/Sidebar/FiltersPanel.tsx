'use client';
import { useState } from 'react';
import type { RowData } from '@tanstack/react-table';
import type { GridColumn } from '../../types';
import { useGridUi } from '../GridContext';
import { ColumnFilter } from '../../features/filter/ColumnFilter';
import { isSystemColumn } from '../../core/columns';

/** Every filterable column with its filter editor. */
export function FiltersPanel() {
  const { grid } = useGridUi();
  const columns = grid.table.getAllLeafColumns().filter((c) => !isSystemColumn(c.id) && c.getCanFilter());
  if (columns.length === 0) return <p className="p-2 text-dg-muted">{grid.locale.noFilterableColumns}</p>;
  return (
    <div className="flex flex-col">
      {columns.map((c) => (
        <FilterSection key={c.id} column={c} filtered={c.getIsFiltered()} />
      ))}
    </div>
  );
}

/** Opens when its column gets a filter; after that only the user closes it, so emptying a value doesn't. */
function FilterSection({ column, filtered }: { column: GridColumn<RowData>; filtered: boolean }) {
  const { grid } = useGridUi();
  const [open, setOpen] = useState(filtered);
  const [wasFiltered, setWasFiltered] = useState(filtered);
  if (wasFiltered !== filtered) {
    setWasFiltered(filtered);
    if (filtered) setOpen(true);
  }
  return (
    <details className="border-b border-dg-border" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer px-2 py-1.5 font-medium">
        {grid.getLabel(column.id)}
        {filtered ? <span className="ms-1.5 inline-block size-2 rounded-full bg-dg-accent" aria-label={grid.locale.activeFilters} /> : null}
      </summary>
      <ColumnFilter column={column} active={open} />
    </details>
  );
}

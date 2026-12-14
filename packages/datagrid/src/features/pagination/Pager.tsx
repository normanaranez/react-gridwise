'use client';
import type { RowData } from '@tanstack/react-table';
import { useGridUi } from '../../components/GridContext';
import { IconChevronRight } from '../../components/Icons';

const DEFAULT_SIZES = [10, 25, 50, 100];
const button = 'inline-flex h-7 w-7 items-center justify-center rounded-dg hover:bg-dg-hover disabled:pointer-events-none disabled:opacity-40';

/** Chevrons point the way pages go, so they flip in right-to-left layouts. */
function Chevron({ back = false, double = false }: { back?: boolean; double?: boolean }) {
  const one = <IconChevronRight width={14} height={14} className={back ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180'} />;
  return double ? (
    <span aria-hidden className="flex -space-x-2">
      {one}
      {one}
    </span>
  ) : (
    <span aria-hidden className="flex">{one}</span>
  );
}

/** The pager bar under the grid (`pagination`): page size, the rows shown, the page, and the page buttons. */
export function Pager<TData extends RowData>() {
  const ui = useGridUi<TData>();
  const { grid } = ui;
  const p = grid.pagination;
  if (!p) return null;
  const t = grid.locale;
  const sizes = ui.props.pageSizeOptions ?? DEFAULT_SIZES;
  const options = sizes.includes(p.pageSize) ? sizes : [...sizes, p.pageSize].sort((a, b) => a - b);
  // While a server page loads there are no rows yet: show the range it will have.
  const loading = !grid.rows.length && grid.data.isFetching;
  const shown = loading ? Math.min(p.pageSize, Math.max(0, (p.rowCount ?? Infinity) - p.pageIndex * p.pageSize)) : grid.rows.length;
  const from = shown ? p.pageIndex * p.pageSize + 1 : 0;
  const to = p.pageIndex * p.pageSize + shown;
  return (
    <nav
      aria-label={t.pagination}
      className={`flex flex-wrap items-center justify-end gap-x-4 gap-y-1 border-t border-dg-border px-2 py-1 text-xs ${ui.classNames.pager ?? ''}`}
    >
      <label className="flex items-center gap-2">
        <span>{t.rowsPerPage}</span>
        <select
          className="h-7 rounded-dg border border-dg-input-border bg-dg-input px-1"
          value={p.pageSize}
          onChange={(e) => p.setPagination({ pageSize: Number(e.target.value) })}
        >
          {options.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <span>{t.pageRange(from, to, p.rowCount)}</span>
      <span>{t.pageStatus(p.pageIndex + 1, p.pageCount)}</span>
      <span className="flex items-center gap-0.5">
        <button type="button" className={button} aria-label={t.firstPage} title={t.firstPage} disabled={!p.canPreviousPage} onClick={() => p.setPagination({ pageIndex: 0 })}>
          <Chevron back double />
        </button>
        <button type="button" className={button} aria-label={t.previousPage} title={t.previousPage} disabled={!p.canPreviousPage} onClick={() => p.setPagination({ pageIndex: p.pageIndex - 1 })}>
          <Chevron back />
        </button>
        <button type="button" className={button} aria-label={t.nextPage} title={t.nextPage} disabled={!p.canNextPage} onClick={() => p.setPagination({ pageIndex: p.pageIndex + 1 })}>
          <Chevron />
        </button>
        {p.pageCount !== undefined ? (
          <button type="button" className={button} aria-label={t.lastPage} title={t.lastPage} disabled={!p.canNextPage} onClick={() => p.setPagination({ pageIndex: p.pageCount! - 1 })}>
            <Chevron double />
          </button>
        ) : null}
      </span>
    </nav>
  );
}

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DataGrid, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
}
const data: Item[] = [
  { id: '1', name: 'Ada' },
  { id: '2', name: 'Arc' },
  { id: '3', name: 'Bob' },
];
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
const searchbox = () => screen.getByRole<HTMLInputElement>('searchbox');
const type = (value: string) => fireEvent.change(searchbox(), { target: { value } });
const rowIds = () => Array.from(document.querySelectorAll('[data-row-id]'), (r) => r.getAttribute('data-row-id'));

describe('typing in the search box', () => {
  it('keeps a letter typed while the previous search is being applied', async () => {
    render(<DataGrid<Item> columns={columns} data={data} getRowId={(r) => r.id} height={400} />);
    // Runs once the rows for "a" are in the page, before React's effects: a fast typist in a big grid.
    const typeOn = new MutationObserver(() => {
      if (rowIds().length !== 2) return;
      typeOn.disconnect();
      type('ar');
    });
    typeOn.observe(document.body, { childList: true, subtree: true, characterData: true });
    type('a');
    await waitFor(() => expect(rowIds()).toEqual(['2']), { timeout: 2000 });
    expect(searchbox().value).toBe('ar');
  });

  it('is emptied when the search is cleared elsewhere, and can search for the same text again', async () => {
    render(<DataGrid<Item> columns={columns} data={data} getRowId={(r) => r.id} height={400} />);
    type('ar');
    await waitFor(() => expect(rowIds()).toEqual(['2']));
    fireEvent.click(screen.getByRole('button', { name: /Clear all filters/i }));
    await waitFor(() => expect(searchbox().value).toBe(''));
    expect(rowIds()).toEqual(['1', '2', '3']);
    type('ar');
    await waitFor(() => expect(rowIds()).toEqual(['2']));
    expect(searchbox().value).toBe('ar');
  });
});

describe('typing in the filter row', () => {
  const box = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Filter Name' });
  const typeFilter = (value: string) => fireEvent.change(box(), { target: { value } });
  const renderFilters = () => render(<DataGrid<Item> columns={columns} data={data} getRowId={(r) => r.id} height={400} floatingFilters />);

  it('keeps a letter typed while the previous filter is being applied', async () => {
    renderFilters();
    // As above: the rows for "a" are in the page and React's effects haven't run.
    const typeOn = new MutationObserver(() => {
      if (rowIds().length !== 2) return;
      typeOn.disconnect();
      typeFilter('ar');
      // The next letter goes after what the box shows once the effects have run.
      setTimeout(() => typeFilter(`${box().value}c`), 100);
    });
    typeOn.observe(document.body, { childList: true, subtree: true, characterData: true });
    typeFilter('a');
    await waitFor(() => expect(rowIds()).toEqual(['2']), { timeout: 2000 });
    await waitFor(() => expect(screen.getByText(/contains “/).textContent).toContain('“arc”'));
    expect(box().value).toBe('arc');
  });

  it('is emptied when the filter is cleared elsewhere, and can filter by the same text again', async () => {
    renderFilters();
    typeFilter('ar');
    await waitFor(() => expect(rowIds()).toEqual(['2']));
    fireEvent.click(screen.getByRole('button', { name: /Clear all filters/i }));
    await waitFor(() => expect(box().value).toBe(''));
    expect(rowIds()).toEqual(['1', '2', '3']);
    typeFilter('ar');
    await waitFor(() => expect(rowIds()).toEqual(['2']));
    expect(box().value).toBe('ar');
  });
});

describe('aria-rowcount', () => {
  it('counts the rows left by a search, not all rows', async () => {
    render(<DataGrid<Item> columns={columns} data={data} getRowId={(r) => r.id} height={400} />);
    expect(screen.getByRole('grid').getAttribute('aria-rowcount')).toBe('4');
    type('bob');
    await waitFor(() => expect(rowIds()).toEqual(['3']));
    expect(screen.getByRole('grid').getAttribute('aria-rowcount')).toBe('2');
  });
});

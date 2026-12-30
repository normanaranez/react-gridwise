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

describe('aria-rowcount', () => {
  it('counts the rows left by a search, not all rows', async () => {
    render(<DataGrid<Item> columns={columns} data={data} getRowId={(r) => r.id} height={400} />);
    expect(screen.getByRole('grid').getAttribute('aria-rowcount')).toBe('4');
    type('bob');
    await waitFor(() => expect(rowIds()).toEqual(['3']));
    expect(screen.getByRole('grid').getAttribute('aria-rowcount')).toBe('2');
  });
});

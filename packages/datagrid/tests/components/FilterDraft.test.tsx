import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createRef } from 'react';
import { buildColumnTree, createDefaultConfig } from '@gridwise/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataGrid, type DataGridProps, type DataGridRef, type GridColumnDef, type GridConfig } from '../../src';
import { col } from '../fixtures';

interface Item {
  id: string;
  name: string;
  age: number;
  joined: string;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', age: 20, joined: '2024-01-02' },
  { id: 'b', name: 'Bob', age: 30, joined: '2024-02-02' },
  { id: 'c', name: 'Cleo', age: 40, joined: '2024-03-02' },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'age', header: 'Age', meta: { dataType: 'number' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];

let ref = createRef<DataGridRef<Item>>();
const onFilterChange = vi.fn();
beforeEach(() => {
  ref = createRef();
  onFilterChange.mockClear();
});
const renderGrid = (props: Partial<DataGridProps<Item>> = {}) =>
  render(<DataGrid<Item> ref={ref} columns={columns} data={data} getRowId={(r) => r.id} height={300} onFilterChange={onFilterChange} {...props} />);
const renderSidebar = (props: Partial<DataGridProps<Item>> = {}) =>
  renderGrid({ sidebar: { columns: false, filters: true }, initialConfig: { sidebarOpen: true }, ...props });

const rows = () => [...document.querySelectorAll('[role="row"][data-row-id]')].map((r) => r.getAttribute('data-row-id'));
const openPopup = async (label: string) => {
  fireEvent.click(screen.getByRole('button', { name: `Filter ${label}` }));
  await screen.findByLabelText(`${label} Condition`);
};
const condition = (label: string) => screen.getByLabelText(`${label} Condition`);
const choose = (label: string, op: string) => fireEvent.change(condition(label), { target: { value: op } });
const type = (label: string, value: string) => fireEvent.input(screen.getByLabelText(`${label} Value`), { target: { value } });
const setFilters = (columnFilters: GridConfig['columnFilters']) => act(() => ref.current!.setConfig({ columnFilters }));

const section = (label: string) =>
  within(screen.getByRole('complementary')).getByText(label, { selector: 'summary' }).closest('details') as HTMLDetailsElement;
/** The user opens or closes a section: the browser flips `open`, then fires `toggle`. */
const toggle = async (label: string) => {
  const open = !section(label).open;
  fireEvent.click(section(label).querySelector('summary')!);
  await waitFor(() => expect(section(label).open).toBe(open));
  // `toggle` is fired in a later task.
  await act(() => new Promise((r) => setTimeout(r, 20)));
  expect(section(label).open).toBe(open);
};

describe('the filter editor keeps what is not finished', () => {
  it.each([
    ['Age', 'greaterThan', '20', { kind: 'number', op: 'greaterThan', value: 20 }, ['b', 'c']],
    ['Name', 'startsWith', 'B', { kind: 'text', op: 'startsWith', value: 'B' }, ['b']],
    ['Joined', 'before', '2024-02-02', { kind: 'date', op: 'before', value: '2024-02-02' }, ['a']],
  ])('keeps a condition chosen before its value: %s', async (label, op, value, filter, shown) => {
    renderGrid();
    await openPopup(label);
    choose(label, op);
    expect(condition(label)).toHaveValue(op);
    expect(onFilterChange).not.toHaveBeenCalled();
    type(label, value);
    expect(onFilterChange.mock.calls).toEqual([[[{ id: label.toLowerCase(), value: filter }], '']]);
    expect(condition(label)).toHaveValue(op);
    expect(rows()).toEqual(shown);
  });

  it('keeps the condition when the value is emptied', async () => {
    renderGrid();
    await openPopup('Age');
    type('Age', '20');
    choose('Age', 'greaterThan');
    type('Age', '');
    expect(condition('Age')).toHaveValue('greaterThan');
    expect(rows()).toEqual(['a', 'b', 'c']);
    type('Age', '30');
    expect(rows()).toEqual(['c']);
  });

  it('shows the filter set from elsewhere instead of the draft', async () => {
    renderGrid();
    await openPopup('Age');
    choose('Age', 'greaterThan');
    setFilters([{ id: 'age', value: { kind: 'number', op: 'lessThan', value: 25 } }]);
    expect(condition('Age')).toHaveValue('lessThan');
    expect(screen.getByLabelText('Age Value')).toHaveValue(25);
    setFilters([]);
    expect(condition('Age')).toHaveValue('equals');
  });

  it('keeps the draft when another column is filtered', async () => {
    renderGrid();
    await openPopup('Age');
    choose('Age', 'greaterThan');
    setFilters([{ id: 'name', value: { kind: 'text', op: 'contains', value: 'b' } }]);
    expect(condition('Age')).toHaveValue('greaterThan');
  });

  it('undo replaces the draft', async () => {
    renderGrid();
    await openPopup('Age');
    type('Age', '30');
    choose('Age', 'greaterThan');
    expect(rows()).toEqual(['c']);
    act(() => ref.current!.undo());
    expect(rows()).toEqual(['b']);
    expect(condition('Age')).toHaveValue('equals');
  });

  it('Clear filter puts the editor back to its start', async () => {
    renderGrid();
    await openPopup('Age');
    type('Age', '20');
    choose('Age', 'greaterThan');
    fireEvent.click(screen.getByRole('button', { name: 'Clear filter' }));
    expect(condition('Age')).toHaveValue('equals');
    expect(screen.getByLabelText('Age Value')).toHaveValue(null);
  });

  it('between without an end value filters from its start, and the end value completes it', async () => {
    renderGrid();
    await openPopup('Age');
    choose('Age', 'between');
    type('Age', '30');
    expect(rows()).toEqual(['b', 'c']);
    fireEvent.input(screen.getByLabelText('Age To'), { target: { value: '35' } });
    expect(rows()).toEqual(['b']);
  });

  it('sends a value typed back before the app has applied its config', async () => {
    // The app gets the changes but hasn't passed a new `config` yet.
    const config: GridConfig = createDefaultConfig(
      {
        version: 1,
        tree: buildColumnTree(['name', 'age', 'joined'].map((id) => col(id))),
        alignment: {},
        columnVisibility: {},
        density: 'standard',
        sidebarOpen: false,
      },
      { columnFilters: [{ id: 'age', value: { kind: 'number', op: 'equals', value: 20 } }] },
    );
    renderGrid({ config });
    await openPopup('Age');
    type('Age', '200');
    expect(screen.getByLabelText('Age Value')).toHaveValue(200);
    type('Age', '20');
    expect(onFilterChange.mock.calls.map(([filters]) => filters[0].value.value)).toEqual([200, 20]);
  });

  it('closing the popup drops an unfinished condition', async () => {
    renderGrid();
    await openPopup('Age');
    choose('Age', 'greaterThan');
    fireEvent.keyDown(condition('Age'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByLabelText('Age Condition')).not.toBeInTheDocument());
    await openPopup('Age');
    expect(condition('Age')).toHaveValue('equals');
  });
});

describe('sidebar filter sections', () => {
  const ageFilter: GridConfig['columnFilters'] = [{ id: 'age', value: { kind: 'number', op: 'greaterThan', value: 20 } }];

  it('a section stays open when its value is emptied', async () => {
    renderSidebar({ initialConfig: { sidebarOpen: true, columnFilters: ageFilter } });
    expect(section('Age').open).toBe(true);
    expect(section('Name').open).toBe(false);
    type('Age', '');
    expect(rows()).toEqual(['a', 'b', 'c']);
    expect(section('Age').open).toBe(true);
    expect(condition('Age')).toHaveValue('greaterThan');
  });

  it('collapsing a section drops its unfinished condition', async () => {
    renderSidebar();
    await toggle('Age');
    choose('Age', 'greaterThan');
    expect(condition('Age')).toHaveValue('greaterThan');
    await toggle('Age');
    await toggle('Age');
    expect(condition('Age')).toHaveValue('equals');
  });

  it('leaving the Filters tab drops an unfinished condition', async () => {
    renderSidebar({ sidebar: { columns: true, filters: true, defaultTab: 'filters' } });
    await toggle('Age');
    choose('Age', 'greaterThan');
    fireEvent.click(screen.getByRole('tab', { name: 'Columns' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Filters' }));
    expect(condition('Age')).toHaveValue('equals');
  });

  it('a section opens when a filter arrives, and then only the user closes it', async () => {
    renderSidebar();
    setFilters(ageFilter);
    expect(section('Age').open).toBe(true);
    await toggle('Age');
    setFilters([...ageFilter, { id: 'name', value: { kind: 'text', op: 'contains', value: 'b' } }]);
    expect(section('Age').open).toBe(false);
    expect(section('Name').open).toBe(true);
    setFilters([]);
    expect(section('Name').open).toBe(true);
  });
});

import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { DataGrid, type ConfigChangeMeta, type DataGridProps, type DataGridRef, type GridColumnDef, type GridConfig } from '../../src';

interface Item {
  id: string;
  name: string;
  email: string;
  salary: number;
}
const data: Item[] = [
  { id: 'a', name: 'Ada', email: 'ada@x.io', salary: 2 },
  { id: 'b', name: 'Bob', email: 'bob@x.io', salary: 1 },
];
const columns: GridColumnDef<Item>[] = [
  { accessorKey: 'name', header: 'Name', meta: { editable: true } },
  { id: 'contact', header: 'Contact', columns: [{ accessorKey: 'email', header: 'Email' }] },
  { accessorKey: 'salary', header: () => <em>Pay</em>, meta: { label: 'Salary' } },
];

function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const ref = createRef<DataGridRef<Item>>();
  const onConfigChange = vi.fn<(c: GridConfig, change: ConfigChangeMeta) => void>();
  const utils = render(
    <DataGrid<Item> ref={ref} columns={columns} data={data} getRowId={(r) => r.id} height={400} columnRenaming onConfigChange={onConfigChange} {...props} />,
  );
  return { ref, onConfigChange, ...utils };
}
const header = (id: string) => document.querySelector<HTMLElement>(`[role="columnheader"][data-col-id="${id}"]`)!;
const input = () => screen.queryByRole('textbox', { name: /^New name for/ }) as HTMLInputElement | null;
const openMenu = (id: string) => {
  fireEvent.contextMenu(header(id));
  return within(screen.getByRole('menu'));
};
const startRename = (id: string) => {
  act(() => header(id).focus());
  fireEvent.keyDown(header(id), { key: 'F2' });
  return input()!;
};
const rename = (id: string, text: string) => {
  const box = startRename(id);
  fireEvent.change(box, { target: { value: text } });
  fireEvent.keyDown(box, { key: 'Enter' });
};

describe('renaming a column', () => {
  test('is off by default: no menu item, and F2 does nothing', () => {
    renderGrid({ columnRenaming: undefined });
    expect(openMenu('email').queryByRole('menuitem', { name: /Rename column/ })).toBeNull();
    fireEvent.keyDown(header('email'), { key: 'F2' });
    expect(input()).toBeNull();
  });

  test('from the header menu: the title becomes a focused text box, and Enter saves it', async () => {
    const { onConfigChange } = renderGrid();
    fireEvent.click(openMenu('email').getByRole('menuitem', { name: /Rename column/ }));
    const box = input()!;
    expect(box).toHaveAccessibleName('New name for Email');
    expect(box.value).toBe('Email');
    await waitFor(() => expect(box).toHaveFocus());
    fireEvent.change(box, { target: { value: '  Work email ' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(input()).toBeNull();
    expect(header('email')).toHaveTextContent('Work email');
    expect(header('email')).toHaveFocus();
    expect(onConfigChange).toHaveBeenCalledTimes(1);
    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ columnLabels: { email: 'Work email' } }), {
      type: 'rename',
      columnId: 'email',
      from: 'Email',
      to: 'Work email',
    });
  });

  test('F2 on a header opens it, and Escape keeps the old title', () => {
    const { onConfigChange } = renderGrid();
    const box = startRename('email');
    fireEvent.change(box, { target: { value: 'Nope' } });
    fireEvent.keyDown(box, { key: 'Escape' });
    expect(input()).toBeNull();
    expect(header('email')).toHaveTextContent('Email');
    expect(header('email')).toHaveFocus();
    expect(onConfigChange).not.toHaveBeenCalled();
  });

  test('F2 on a header does not open the editor of the cell focused before', () => {
    renderGrid();
    const cell = document.querySelector<HTMLElement>('[data-row-id="a"] [role="gridcell"][data-col-id="name"]')!;
    fireEvent.mouseDown(cell);
    fireEvent.mouseUp(cell);
    expect(startRename('email')).toHaveAccessibleName('New name for Email');
    expect(screen.queryByRole('textbox', { name: 'Edit Name' })).toBeNull();
  });

  test('leaving the text box saves', () => {
    renderGrid();
    const box = startRename('email');
    fireEvent.change(box, { target: { value: 'Mail' } });
    fireEvent.blur(box);
    expect(input()).toBeNull();
    expect(header('email')).toHaveTextContent('Mail');
  });

  test('Enter that confirms an IME composition does not save', () => {
    renderGrid();
    const box = startRename('email');
    fireEvent.keyDown(box, { key: 'Enter', isComposing: true });
    expect(input()).not.toBeNull();
  });

  test('an empty name restores the original', () => {
    const { ref } = renderGrid({ initialConfig: { columnLabels: { email: 'Mail' } } });
    expect(header('email')).toHaveTextContent('Mail');
    rename('email', '  ');
    expect(header('email')).toHaveTextContent('Email');
    expect(ref.current!.getConfig()).not.toHaveProperty('columnLabels');
  });

  test('clicks and keys in the text box do not sort or reach the grid', () => {
    const { ref } = renderGrid();
    const box = startRename('email');
    fireEvent.click(box);
    expect(fireEvent.keyDown(box, { key: ' ' })).toBe(true);
    expect(fireEvent.keyDown(box, { key: 'ArrowLeft' })).toBe(true);
    expect(ref.current!.getConfig().sorting).toEqual([]);
    expect(input()).toBe(box);
  });

  test('column groups can be renamed', () => {
    renderGrid();
    rename('contact', 'Reach');
    expect(header('contact')).toHaveTextContent('Reach');
  });

  test('renamable: false locks a column, and a component header needs renamable: true', () => {
    const { unmount } = renderGrid({ columns: [{ accessorKey: 'name', header: 'Name', meta: { renamable: false } }, columns[2]!] });
    for (const id of ['name', 'salary']) {
      fireEvent.keyDown(header(id), { key: 'F2' });
      expect(input()).toBeNull();
    }
    unmount();
    renderGrid({ columns: [{ ...columns[2]!, meta: { label: 'Salary', renamable: true } } as GridColumnDef<Item>] });
    expect(header('salary').querySelector('em')).not.toBeNull();
    rename('salary', 'Income');
    expect(header('salary')).toHaveTextContent('Income');
    expect(header('salary').querySelector('em')).toBeNull();
  });
});

describe('a renamed column', () => {
  const renamed = { initialConfig: { columnLabels: { email: 'Work email' } } };

  test('keeps its id, and the new title is used across the grid', () => {
    renderGrid({ initialConfig: { ...renamed.initialConfig, columnFilters: [{ id: 'email', value: { kind: 'text', op: 'contains', value: 'a' } }], sidebarOpen: true } });
    expect(header('email')).toBeInTheDocument();
    expect(within(header('email')).getByRole('button', { name: 'Filter Work email' })).toBeInTheDocument();
    expect(within(screen.getByRole('complementary')).getByText('Work email')).toBeInTheDocument();
    expect(screen.queryByText('Email')).toBeNull();
  });

  test('shows without columnRenaming too, so a saved name survives turning the option off', () => {
    renderGrid({ ...renamed, columnRenaming: false });
    expect(header('email')).toHaveTextContent('Work email');
  });

  test('is one undo step', () => {
    const { ref } = renderGrid();
    rename('email', 'Mail');
    act(() => ref.current!.undo());
    expect(header('email')).toHaveTextContent('Email');
    act(() => ref.current!.redo());
    expect(header('email')).toHaveTextContent('Mail');
  });

  test('"Reset this column" restores it, and only it', () => {
    renderGrid({ initialConfig: { columnLabels: { email: 'Work email', name: 'Who' } } });
    fireEvent.click(openMenu('email').getByRole('menuitem', { name: 'Reset this column' }));
    expect(header('email')).toHaveTextContent('Email');
    expect(header('name')).toHaveTextContent('Who');
  });

  test('a view without renamed titles restores them', () => {
    const { ref } = renderGrid();
    const view = ref.current!.getConfig();
    rename('email', 'Mail');
    act(() => ref.current!.setConfig(view));
    expect(header('email')).toHaveTextContent('Email');
  });

  test('is exported with the new title', async () => {
    // jsdom has neither.
    const blobs: Blob[] = [];
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: (b: Blob) => (blobs.push(b), 'blob:test') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: () => {} });
    const { ref } = renderGrid(renamed);
    await act(async () => ref.current!.exportData({ format: 'csv' }));
    const csv = await blobs[0]!.text();
    expect(csv).toContain('Work email');
    expect(csv).not.toContain('Email');
  });
});

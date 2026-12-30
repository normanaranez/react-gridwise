import { createRef } from 'react';
import { act, render } from '@testing-library/react';
import { DataGrid, DataGridThemeProvider, type DataGridProps, type DataGridRef, type GridColumnDef } from '../../src';

interface Item {
  id: string;
  name: string;
}
const columns: GridColumnDef<Item>[] = [{ accessorKey: 'name', header: 'Name' }];
function renderGrid(props: Partial<DataGridProps<Item>> = {}) {
  const ref = createRef<DataGridRef<Item>>();
  render(
    <DataGridThemeProvider density="compact">
      <DataGrid<Item> ref={ref} columns={columns} data={[{ id: 'a', name: 'Ada' }]} getRowId={(r) => r.id} height={300} {...props} />
    </DataGridThemeProvider>,
  );
  return ref;
}
const shown = () => document.querySelector('[data-dg-density]')!.getAttribute('data-dg-density');

describe('density on DataGridThemeProvider', () => {
  it('is the density a grid starts with', () => {
    const ref = renderGrid();
    expect(shown()).toBe('compact');
    expect(ref.current!.getConfig().density).toBe('compact');
  });

  it('gives way to the grid’s own initialConfig, which keeps its other settings', () => {
    renderGrid({ initialConfig: { density: 'comfortable' } });
    expect(shown()).toBe('comfortable');
  });

  it('works beside an initialConfig that says nothing about density', () => {
    const ref = renderGrid({ initialConfig: { sorting: [{ id: 'name', desc: true }] } });
    expect(shown()).toBe('compact');
    expect(ref.current!.getConfig().sorting).toEqual([{ id: 'name', desc: true }]);
  });

  it('gives way to the user’s choice, and is what resetting goes back to', () => {
    const ref = renderGrid();
    act(() => ref.current!.setConfig({ density: 'standard' }));
    expect(shown()).toBe('standard');
    act(() => ref.current!.resetConfig());
    expect(shown()).toBe('compact');
  });
});

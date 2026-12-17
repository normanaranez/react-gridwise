import { useCallback, useEffect, useRef, useState } from 'react';
import { DataGrid, type DataGridRef, type Density, type GridColumnDef, type GridConfig, type SidebarTab } from '@gridwise/react';
import { currency, people, type Person } from './mockApi';

const usd = currency();
const data = people(500);

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'department', header: 'Department', size: 150, meta: { filterType: 'set' } },
  { accessorKey: 'title', header: 'Title', size: 180 },
  { accessorKey: 'salary', header: 'Salary', size: 130, meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
  { accessorKey: 'country', header: 'Country', meta: { filterType: 'set' } },
  { accessorKey: 'status', header: 'Status', size: 120, meta: { filterType: 'set' } },
  { accessorKey: 'joined', header: 'Joined', meta: { dataType: 'date' } },
];

const panels: { tab: SidebarTab; label: string }[] = [
  { tab: 'columns', label: 'Columns' },
  { tab: 'filters', label: 'Filters' },
  { tab: 'views', label: 'Views' },
];
const densities: Density[] = ['compact', 'standard', 'comfortable'];

const field = 'h-8 rounded-md border border-line bg-transparent px-2.5 text-sm text-heading';
const button = 'h-8 rounded-md px-3 text-sm font-medium text-fg-muted transition-colors hover:bg-gw-blue-600/10 hover:text-heading disabled:pointer-events-none disabled:opacity-40';
const group = 'flex items-center gap-0.5 rounded-md border border-line p-0.5';
const divider = 'hidden h-6 w-px bg-line sm:block';

// The grid's own toolbar and sidebar buttons are hidden: everything above the grid is the app's own design,
// and each control calls the grid's ref (setSearch, openSidebar, undo, setConfig, exportData, openShortcuts).
export default function TourCustom() {
  const grid = useRef<DataGridRef<Person>>(null);
  const [state, setState] = useState({
    canUndo: false,
    canRedo: false,
    sidebarOpen: false,
    density: 'standard' as Density,
  });
  // The panel last opened from here, so its button shows as pressed while the sidebar is open.
  const [panel, setPanel] = useState<SidebarTab>('columns');
  const [selected, setSelected] = useState(0);

  // Copies what the controls show from the grid whenever its layout changes. onConfigChange hands over
  // the new config, because it runs before the grid re-renders with it.
  const sync = useCallback((next?: GridConfig) => {
    const api = grid.current;
    if (!api) return;
    const config = next ?? api.getConfig();
    setState({
      canUndo: api.canUndo(),
      canRedo: api.canRedo(),
      sidebarOpen: config.sidebarOpen,
      density: config.density,
    });
  }, []);
  useEffect(() => sync(), [sync]);

  const togglePanel = (tab: SidebarTab) => {
    if (state.sidebarOpen && panel === tab) grid.current?.closeSidebar();
    else grid.current?.openSidebar(tab);
    setPanel(tab);
  };

  return (
    <div>
      <div role="toolbar" aria-label="Employee controls" className="mb-3 flex flex-wrap items-center gap-2 rounded-[var(--radius-control)] border border-line bg-surface p-2">
        <input
          type="search"
          aria-label="Search employees"
          placeholder="Search employees…"
          className={`${field} w-full sm:w-56`}
          onChange={(e) => grid.current?.setSearch(e.target.value)}
        />
        <span className={divider} />
        <div className={group}>
          {panels.map((p) => {
            const open = state.sidebarOpen && panel === p.tab;
            return (
              <button
                key={p.tab}
                type="button"
                aria-pressed={open}
                className={open ? `${button} bg-gw-blue-600 text-white hover:bg-gw-blue-600 hover:text-white` : button}
                onClick={() => togglePanel(p.tab)}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <div className={group}>
          <button type="button" className={button} disabled={!state.canUndo} onClick={() => grid.current?.undo()}>
            Undo
          </button>
          <button type="button" className={button} disabled={!state.canRedo} onClick={() => grid.current?.redo()}>
            Redo
          </button>
        </div>
        <select
          aria-label="Row density"
          className={field}
          value={state.density}
          onChange={(e) => grid.current?.setConfig({ density: e.target.value as Density })}
        >
          {densities.map((d) => (
            <option key={d} value={d}>
              {d[0]!.toUpperCase() + d.slice(1)}
            </option>
          ))}
        </select>
        <div className="ml-auto flex items-center gap-2">
          <span aria-live="polite" className="text-xs text-fg-muted">
            {selected ? `${selected} selected` : ''}
          </span>
          <button type="button" className={button} onClick={() => void grid.current?.exportData({ format: 'csv', fileName: 'employees' })}>
            Export CSV
          </button>
          <button type="button" className={button} onClick={() => grid.current?.openShortcuts()}>
            Shortcuts
          </button>
        </div>
      </div>
      <DataGrid
        ref={grid}
        aria-label="Employees"
        columns={columns}
        data={data}
        getRowId={(r) => r.id}
        height={520}
        showToolbar={false}
        sidebar={{ buttons: false, tabs: ['columns', 'filters', 'views'] }}
        selectionMode="multiple"
        checkboxSelection
        floatingFilters
        onConfigChange={(config) => sync(config)}
        onSelectionChange={(_, rows) => setSelected(rows.length)}
      />
    </div>
  );
}

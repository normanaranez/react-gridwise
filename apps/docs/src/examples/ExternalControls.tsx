import { useCallback, useEffect, useRef, useState } from 'react';
import { DataGrid, type DataGridRef, type GridView, type SidebarTab } from '@gridwise/react';
import { personColumns } from './columns';
import { people, type Person } from './mockApi';

const data = people(300);
const btn = 'rounded-md border border-zinc-300 px-2.5 py-1 text-sm hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800';
const panels: { tab: SidebarTab; label: string }[] = [
  { tab: 'columns', label: 'Columns' },
  { tab: 'filters', label: 'Filters' },
  { tab: 'views', label: 'Views' },
];

// The grid shows no toolbar and no sidebar buttons: every control here is the app's own, calling the grid's ref.
export default function ExternalControls() {
  const grid = useRef<DataGridRef<Person>>(null);
  // What the controls show, copied from the grid whenever the layout or the views change.
  const [state, setState] = useState({ canUndo: false, canRedo: false, views: [] as GridView[], activeViewId: '' });
  const sync = useCallback(() => {
    const api = grid.current;
    if (!api) return;
    setState({ canUndo: api.canUndo(), canRedo: api.canRedo(), views: api.views.state.views, activeViewId: api.views.activeView?.id ?? '' });
  }, []);
  useEffect(sync, [sync]);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label="Search people"
          placeholder="Search people…"
          className="w-48 rounded-md border border-zinc-300 bg-transparent px-2.5 py-1 text-sm dark:border-zinc-700"
          onChange={(e) => grid.current?.setSearch(e.target.value)}
        />
        {panels.map((p) => (
          <button key={p.tab} type="button" className={btn} onClick={() => grid.current?.openSidebar(p.tab)}>
            {p.label}
          </button>
        ))}
        <button type="button" className={btn} disabled={!state.canUndo} onClick={() => grid.current?.undo()}>
          Undo
        </button>
        <button type="button" className={btn} disabled={!state.canRedo} onClick={() => grid.current?.redo()}>
          Redo
        </button>
        <select
          aria-label="Saved view"
          className="rounded-md border border-zinc-300 bg-transparent px-2 py-1 text-sm dark:border-zinc-700"
          value={state.activeViewId}
          onChange={(e) => {
            if (e.target.value) grid.current?.views.apply(e.target.value);
            sync();
          }}
        >
          <option value="">No view</option>
          {state.views.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={btn}
          onClick={() => {
            grid.current?.views.saveAsNew(`View ${state.views.length + 1}`);
            sync();
          }}
        >
          Save view
        </button>
        <button type="button" className={btn} onClick={() => void grid.current?.exportData({ format: 'csv' })}>
          Export CSV
        </button>
        <button type="button" className={btn} onClick={() => grid.current?.openShortcuts()}>
          Shortcuts
        </button>
      </div>
      <DataGrid
        ref={grid}
        columns={personColumns}
        data={data}
        getRowId={(r) => r.id}
        height={400}
        showToolbar={false}
        sidebar={{ buttons: false, tabs: ['columns', 'filters', 'views'] }}
        onConfigChange={sync}
      />
    </div>
  );
}

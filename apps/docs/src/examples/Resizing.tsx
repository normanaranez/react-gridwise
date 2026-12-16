import { useRef } from 'react';
import { DataGrid, type DataGridRef } from '@gridwise/react';
import { groupedPersonColumns } from './columns';
import { people, type Person } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// Drag a header's edge to resize. Double-click the edge to fit the content.
// "Size columns to fit" stretches or shrinks the columns to the grid's width.
// Resizing a group spreads the change over its children.
export default function Resizing() {
  const grid = useRef<DataGridRef<Person>>(null);
  return (
    <div>
      <div className="mb-2 flex gap-2">
        <button
          type="button"
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
          onClick={() => grid.current?.autosizeColumns()}
        >
          Autosize all columns
        </button>
        <button
          type="button"
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700"
          onClick={() => grid.current?.sizeColumnsToFit()}
        >
          Size columns to fit
        </button>
      </div>
      <DataGrid ref={grid} columns={groupedPersonColumns} data={data} getRowId={(r) => r.id} height={400} toolbarControls={allToolbarControls} sidebar={allSidebarTabs} />
    </div>
  );
}

import { useState } from 'react';
import { DataGrid, type DataGridProps, type GridColumnDef } from '@gridwise/react';
import { people, type Person } from './mockApi';

const data = people(300);
const select = 'rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900';
type Size = NonNullable<DataGridProps<Person>['groupPanelSize']>;

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name', size: 140 },
  { accessorKey: 'lastName', header: 'Last name', size: 140 },
  { accessorKey: 'department', header: 'Department' },
  { accessorKey: 'country', header: 'Country' },
  { accessorKey: 'title', header: 'Title' },
];

// `groupPanelSize` scales the chips, the hint and the buttons; `groupPanelHeight` is the bar's minimum height.
export default function GroupPanelSizes() {
  const [size, setSize] = useState<Size>('large');
  const [height, setHeight] = useState(56);
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-2">
        <select aria-label="Group panel size" className={select} value={size} onChange={(e) => setSize(e.target.value as Size)}>
          <option value="small">small</option>
          <option value="medium">medium</option>
          <option value="large">large</option>
        </select>
        <select aria-label="Group panel height" className={select} value={height} onChange={(e) => setHeight(Number(e.target.value))}>
          <option value={40}>40px</option>
          <option value={56}>56px</option>
          <option value={72}>72px</option>
        </select>
      </div>
      <DataGrid
        columns={columns}
        data={data}
        getRowId={(r) => r.id}
        height={360}
        showGroupPanel
        groupPanelSize={size}
        groupPanelHeight={height}
        initialConfig={{ grouping: ['department', 'country'] }}
      />
    </div>
  );
}

import { DataGrid, type GridColumnDef } from '@gridwise/react';
import { currency, people, type Person } from './mockApi';

const data = people(200);
const usd = currency();

const columns: GridColumnDef<Person>[] = [
  { accessorKey: 'firstName', header: 'First name' },
  { accessorKey: 'lastName', header: 'Last name' },
  { accessorKey: 'department', header: 'Department' },
  { accessorKey: 'salary', header: 'Salary', meta: { dataType: 'number', valueFormatter: (v) => usd.format(Number(v)) } },
  // Locked: no "Rename column" in its menu.
  { accessorKey: 'status', header: 'Status', size: 120, meta: { renamable: false } },
];

export default function ColumnRenaming() {
  return (
    <DataGrid
      columns={columns}
      data={data}
      getRowId={(r) => r.id}
      height={400}
      columnRenaming
      initialConfig={{ columnLabels: { department: 'Team' } }}
    />
  );
}

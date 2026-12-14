import { DataGrid } from '@gridwise/react';
import { groupedPersonColumns } from './columns';
import { people } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(200);

// Numbers align right by default. Header and cell alignment are independent:
// here "Email" cells are centred but its header stays left.
export default function Alignment() {
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={groupedPersonColumns}
      data={data}
      getRowId={(r) => r.id}
      height={400}
      initialConfig={{ alignment: { email: { align: 'center' }, work: { headerAlign: 'left' } } }}
    />
  );
}

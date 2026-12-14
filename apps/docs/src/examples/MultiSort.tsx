import { DataGrid } from '@gridwise/react';
import { personColumns } from './columns';
import { people } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(1000);

// Click a header to sort; Shift+click (or Shift+Enter) adds a secondary sort.
// The small numbers next to the arrows show the sort order.
export default function MultiSort() {
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={personColumns}
      data={data}
      getRowId={(r) => r.id}
      height={420}
      initialConfig={{ sorting: [{ id: 'department', desc: false }, { id: 'salary', desc: true }] }}
    />
  );
}

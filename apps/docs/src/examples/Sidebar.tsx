import { DataGrid } from '@gridwise/react';
import { groupedPersonColumns } from './columns';
import { people } from './mockApi';
import { allToolbarControls } from './toolbar';

const data = people(300);

// The sidebar lists every column as a tree: show/hide, search, pin, align,
// and drag to reorder with the same rules as the headers.
export default function Sidebar() {
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      columns={groupedPersonColumns}
      data={data}
      getRowId={(r) => r.id}
      height={460}
      sidebar={{ position: 'right', columns: true, filters: true, views: true, defaultTab: 'columns' }}
      initialConfig={{ sidebarOpen: true }}
    />
  );
}

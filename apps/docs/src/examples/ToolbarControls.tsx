import { DataGrid } from '@gridwise/react';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(200);

// Only search shows by default. Turn on the controls you want; leave out the rest.
export default function ToolbarControls() {
  return (
    <DataGrid
      columns={personColumns}
      data={data}
      getRowId={(r) => r.id}
      height={360}
      toolbarControls={{
        search: true,
        undoRedo: true,
        density: true,
        export: true,
        shortcuts: true,
        sidebarToggle: true,
      }}
      sidebar={{ columns: true, filters: true, views: true }}
    />
  );
}

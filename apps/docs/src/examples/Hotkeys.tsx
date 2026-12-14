import { DataGrid } from '@gridwise/react';
import { personColumns } from './columns';
import { people } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// Rebind or disable any shortcut. Press ? inside the grid to see the list.
export default function Hotkeys() {
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={personColumns}
      data={data}
      getRowId={(r) => r.id}
      height={420}
      cellSelection
      hotkeys={{ bindings: { toggleSidebar: 'Mod+Shift+S', export: null } }}
    />
  );
}

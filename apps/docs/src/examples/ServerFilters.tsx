import { DataGrid } from '@gridwise/react';
import { personColumns } from './columns';
import { fetchPeople, getFilterOptions } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// With `fetchPage`, filtering and sorting are manual: the grid sends them to the
// server. Set filters load their options from the server too.
export default function ServerFilters() {
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={personColumns}
      fetchPage={fetchPeople}
      getFilterOptions={getFilterOptions}
      getRowId={(r) => r.id}
      height={460}
      floatingFilters
    />
  );
}

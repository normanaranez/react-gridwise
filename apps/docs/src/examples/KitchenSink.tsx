import { DataGrid, localStorageAdapter } from '@gridwise/react';
import { groupedPersonColumns } from './columns';
import { fetchAllPeople, fetchPeople, getFilterOptions } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const storage = localStorageAdapter('docs');

// Everything on: 100k rows from a paged "server", grouped headers, pinning,
// floating filters, checkbox selection, cell ranges, sidebar and persistence.
export default function KitchenSink() {
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      aria-label="Employees"
      columns={groupedPersonColumns}
      fetchPage={fetchPeople}
      fetchAllForExport={fetchAllPeople}
      getFilterOptions={getFilterOptions}
      getRowId={(r) => r.id}
      height={560}
      selectionMode="multiple"
      checkboxSelection
      cellSelection
      floatingFilters
      storage={storage}
      storageKey="kitchen-sink"
      initialConfig={{ columnPinning: { left: ['name'], right: [] } }}
    />
  );
}

import { DataGrid } from '@gridwise/react';
import { personColumns } from './columns';
import { fetchPeople } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

// `fetchPage` receives the cursor, page size, sorting, filters and an AbortSignal.
// Sorting and filtering are sent to the "server"; the grid refetches from page 1.
export default function InfiniteScroll() {
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={personColumns}
      fetchPage={fetchPeople}
      pageSize={100}
      loadMoreThreshold={20}
      getRowId={(r) => r.id}
      height={460}
    />
  );
}

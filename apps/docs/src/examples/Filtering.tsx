import { DataGrid } from '@gridwise/react';
import { personColumns } from './columns';
import { people } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(2000);

// Text, number, date and set filters are picked from `meta.filterType`
// or `meta.dataType`. Floating filters add a quick-filter row under the headers,
// and `filterConditions={2}` lets a column filter by two conditions.
// `dateFilterPresets` chooses the date presets.
export default function Filtering() {
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={personColumns}
      data={data}
      getRowId={(r) => r.id}
      height={460}
      floatingFilters
      filterConditions={2}
      dateFilterPresets={['today', 'last30Days', 'lastMonth', 'thisYear', 'lastYear']}
      initialConfig={{ columnFilters: [{ id: 'age', value: { kind: 'number', op: 'greaterThanOrEqual', value: 40 } }] }}
    />
  );
}

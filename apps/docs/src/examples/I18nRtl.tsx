import { DataGrid, ar } from '@gridwise/react';
import { personColumns } from './columns';
import { people } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(300);

// In RTL, pinned-left columns sit on the right edge, arrow keys are mirrored,
// and resize handles flip sides.
export default function I18nRtl() {
  return (
    <DataGrid
      toolbarControls={allToolbarControls}
      sidebar={allSidebarTabs}
      columns={personColumns}
      data={data}
      getRowId={(r) => r.id}
      height={420}
      dir="rtl"
      locale={ar}
      initialConfig={{ columnPinning: { left: ['firstName'], right: [] } }}
    />
  );
}

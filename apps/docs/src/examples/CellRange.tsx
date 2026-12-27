import { DataGrid } from '@gridwise/react';
import { personColumns } from './columns';
import { people } from './mockApi';
import { allSidebarTabs, allToolbarControls } from './toolbar';

const data = people(500);

// Drag across cells (or Shift+arrows) to select a range, then Ctrl/Cmd+C.
// The copy is tab-separated, so it pastes straight into Excel or Sheets.
export default function CellRange() {
  return <DataGrid columns={personColumns} data={data} getRowId={(r) => r.id} height={420} cellSelection copyHeaders showSelectionSummary toolbarControls={allToolbarControls} sidebar={allSidebarTabs} />;
}

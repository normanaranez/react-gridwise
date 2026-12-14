import { DataGrid } from '@normanaranez/react-gridwise';
import { personColumns } from './columns';
import { people } from './mockApi';

const data = people(500);

// Client data, one page at a time. The pager offers 10, 25, 50 or 100 rows per page.
export default function Pagination() {
  return <DataGrid columns={personColumns} data={data} getRowId={(r) => r.id} height={460} pagination />;
}

import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useGridInfiniteQuery } from '../../src/reactQuery';
import type { FetchPageParams } from '../../src';

describe('useGridInfiniteQuery', () => {
  it('passes each page its pageIndex, also when React Query refetches every page', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const fetchPage = vi.fn(async (p: FetchPageParams) => ({ rows: [{ id: String(p.pageIndex) }], nextCursor: { after: p.pageIndex } }));
    const { result } = renderHook(() => useGridInfiniteQuery<{ id: string }>({ queryKey: ['t'], fetchPage }), { wrapper });
    await waitFor(() => expect(result.current.dataSource.rows).toHaveLength(1));
    act(() => result.current.dataSource.fetchNextPage());
    await waitFor(() => expect(result.current.dataSource.rows).toHaveLength(2));
    expect(fetchPage.mock.calls.map((c) => c[0].pageIndex)).toEqual([0, 1]);
    // A refetch reloads page 0 then page 1 again, with cursors rebuilt as new objects.
    act(() => result.current.dataSource.retry());
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(4));
    expect(fetchPage.mock.calls.map((c) => c[0].pageIndex)).toEqual([0, 1, 0, 1]);
  });
});

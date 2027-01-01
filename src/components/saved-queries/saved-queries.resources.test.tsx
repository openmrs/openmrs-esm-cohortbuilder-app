import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { SWRConfig, useSWRConfig } from 'swr';
import { openmrsFetch, useOpenmrsFetchAll } from '@openmrs/esm-framework';
import { savedQueriesKey, useQueries } from './saved-queries.resources';

const mockOpenmrsFetch = vi.mocked(openmrsFetch);
const mockUseOpenmrsFetchAll = vi.mocked(useOpenmrsFetchAll);
const realUseOpenmrsFetchAll = mockUseOpenmrsFetchAll.getMockImplementation();

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <SWRConfig value={{ dedupingInterval: 0, provider: () => new Map() }}>{children}</SWRConfig>
);

describe('useQueries', () => {
  it('lists the queries from every page and refreshes them after a query is saved', async () => {
    const queries = Array.from({ length: 61 }, (_, i) => ({ uuid: `query-${i + 1}`, name: `Query ${i + 1}` }));
    // The server returns 50 results per page.
    mockOpenmrsFetch.mockImplementation(async (url: string) => {
      const startIndex = Number(new URL(url, 'http://localhost').searchParams.get('startIndex'));
      const next = `http://localhost/openmrs${savedQueriesKey}&startIndex=${startIndex + 50}`;
      const links = startIndex + 50 < queries.length ? [{ rel: 'next', uri: next }] : [];
      return { data: { results: queries.slice(startIndex, startIndex + 50), links } } as never;
    });
    // The framework mock runs the real hook, which would fetch with the real openmrsFetch.
    mockUseOpenmrsFetchAll.mockImplementation((url, options) =>
      realUseOpenmrsFetchAll(url, { ...options, fetcher: openmrsFetch }),
    );

    const { result } = renderHook(() => ({ ...useQueries(), swrMutate: useSWRConfig().mutate }), { wrapper });

    await waitFor(() => expect(result.current.queries).toHaveLength(61));
    expect(result.current.queries[60]).toEqual({ id: 'query-61', name: 'Query 61', description: undefined });

    queries.push({ uuid: 'query-62', name: 'Query 62' });
    await act(() => result.current.swrMutate((key) => typeof key === 'string' && key.startsWith(savedQueriesKey)));

    await waitFor(() => expect(result.current.queries).toHaveLength(62));
  });
});

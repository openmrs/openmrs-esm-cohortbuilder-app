import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { SWRConfig, useSWRConfig } from 'swr';
import { openmrsFetch, useOpenmrsFetchAll } from '@openmrs/esm-framework';
import { savedCohortsKey, useCohorts } from './saved-cohorts.resources';

const mockOpenmrsFetch = vi.mocked(openmrsFetch);
const mockUseOpenmrsFetchAll = vi.mocked(useOpenmrsFetchAll);
const realUseOpenmrsFetchAll = mockUseOpenmrsFetchAll.getMockImplementation();

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <SWRConfig value={{ dedupingInterval: 0, provider: () => new Map() }}>{children}</SWRConfig>
);

describe('useCohorts', () => {
  it('lists the cohorts from every page and refreshes them after a cohort is saved', async () => {
    const cohorts = Array.from({ length: 61 }, (_, i) => ({ uuid: `cohort-${i + 1}`, name: `Cohort ${i + 1}` }));
    // The server returns 50 results per page.
    mockOpenmrsFetch.mockImplementation(async (url: string) => {
      const startIndex = Number(new URL(url, 'http://localhost').searchParams.get('startIndex'));
      const next = `http://localhost/openmrs${savedCohortsKey}&startIndex=${startIndex + 50}`;
      const links = startIndex + 50 < cohorts.length ? [{ rel: 'next', uri: next }] : [];
      return { data: { results: cohorts.slice(startIndex, startIndex + 50), links } } as never;
    });
    // The framework mock runs the real hook, which would fetch with the real openmrsFetch.
    mockUseOpenmrsFetchAll.mockImplementation((url, options) =>
      realUseOpenmrsFetchAll(url, { ...options, fetcher: openmrsFetch }),
    );

    const { result } = renderHook(() => ({ ...useCohorts(), swrMutate: useSWRConfig().mutate }), { wrapper });

    await waitFor(() => expect(result.current.cohorts).toHaveLength(61));
    expect(result.current.cohorts[60]).toEqual({ id: 'cohort-61', name: 'Cohort 61', description: undefined });

    cohorts.push({ uuid: 'cohort-62', name: 'Cohort 62' });
    await act(() => result.current.swrMutate((key) => typeof key === 'string' && key.startsWith(savedCohortsKey)));

    await waitFor(() => expect(result.current.cohorts).toHaveLength(62));
  });
});

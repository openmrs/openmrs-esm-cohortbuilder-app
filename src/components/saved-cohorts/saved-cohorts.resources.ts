import { useMemo } from 'react';
import { type FetchResponse, openmrsFetch, restBaseUrl, useOpenmrsFetchAll } from '@openmrs/esm-framework';
import type { Cohort, DefinitionDataRow } from '../../types';

/** URL of the saved cohorts list. Other components revalidate the SWR keys that start with it after saving a cohort. */
export const savedCohortsKey = `${restBaseUrl}/cohort?v=full`;

export function useCohorts() {
  const { data, error, isLoading, isValidating, mutate } = useOpenmrsFetchAll<Cohort>(savedCohortsKey);

  const mappedCohorts: Array<DefinitionDataRow> = useMemo(() => {
    return data?.map((cohort) => ({
      id: cohort.uuid,
      name: cohort.name,
      description: cohort.description,
    }));
  }, [data]);

  return {
    cohorts: mappedCohorts ?? [],
    error,
    isLoading,
    isValidating,
    mutate,
  };
}

export const onDeleteCohort = async (cohort: string) => {
  const result: FetchResponse = await openmrsFetch(`${restBaseUrl}/cohort/${cohort}`, {
    method: 'DELETE',
  });
  return result;
};

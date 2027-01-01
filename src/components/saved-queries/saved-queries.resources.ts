import { useMemo } from 'react';
import { type FetchResponse, openmrsFetch, restBaseUrl, useOpenmrsFetchAll } from '@openmrs/esm-framework';
import type { DefinitionDataRow, Response } from '../../types';

/** URL of the saved queries list. Other components revalidate the SWR keys that start with it after saving a query. */
export const savedQueriesKey = `${restBaseUrl}/reportingrest/dataSetDefinition?v=full`;

export function useQueries() {
  const { data, error, isLoading, mutate } = useOpenmrsFetchAll<Response>(savedQueriesKey);

  const mappedQueries: Array<DefinitionDataRow> = useMemo(() => {
    return data?.map((query) => ({
      id: query.uuid,
      name: query.name.replace('[AdHocDataExport]', ''),
      description: query.description,
    }));
  }, [data]);

  return {
    queries: mappedQueries ?? [],
    error,
    isLoading,
    mutate,
  };
}

export const deleteDataSet = async (queryID: string) => {
  const dataset: FetchResponse = await openmrsFetch(`${restBaseUrl}/reportingrest/adhocdataset/${queryID}?purge=true`, {
    method: 'DELETE',
  });
  return dataset;
};

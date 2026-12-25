import { describe, it, expect } from 'vitest';
import { type DropdownValue } from '../../types';
import { getDescription, getQueryDetails } from './search-by-location.utils';

const isolationWard: DropdownValue = { id: 0, label: 'Isolation Ward', value: 'ac7d7773-fe9f-11ec-8b9b-0242ac1b0002' };
const armaniHospital: DropdownValue = {
  id: 1,
  label: 'Armani Hospital',
  value: '8d8718c2-c2cc-11de-8d13-0010c6dffd0f',
};
const pharmacy: DropdownValue = { id: 2, label: 'Pharmacy', value: '8d871afc-c2cc-11de-8d13-0010c6dffd0f' };

const allLocations = [isolationWard, armaniHospital, pharmacy];

// The component always passes an array, but the util guards with `?.`, so a missing
// selection is a real input. The cast keeps the test inside the declared signature.
const missingLocations = undefined as unknown as DropdownValue[];

describe('getDescription', () => {
  it('describes a single location by its label', () => {
    expect(getDescription('ANY', [pharmacy])).toBe('Patients in Pharmacy (by method ANY_ENCOUNTER).');
  });

  it('joins several locations with commas, in the order they were selected', () => {
    expect(getDescription('ANY', allLocations)).toBe(
      'Patients in Isolation Ward, Armani Hospital, Pharmacy (by method ANY_ENCOUNTER).',
    );
  });

  it('describes any location when nothing is selected', () => {
    expect(getDescription('ANY', [])).toBe('Patients in any location (by method ANY_ENCOUNTER).');
  });

  it('describes any location when the selection is missing', () => {
    expect(getDescription('LAST', missingLocations)).toBe('Patients in any location (by method LATEST_ENCOUNTER).');
  });

  it('describes any location when the selection is null', () => {
    expect(getDescription('FIRST', null as unknown as DropdownValue[])).toBe(
      'Patients in any location (by method EARLIEST_ENCOUNTER).',
    );
  });

  it.each([
    ['FIRST', 'EARLIEST_ENCOUNTER'],
    ['LAST', 'LATEST_ENCOUNTER'],
    ['ANY', 'ANY_ENCOUNTER'],
  ])('names the encounter method for %s', (method, expectedMethod) => {
    expect(getDescription(method, [pharmacy])).toBe(`Patients in Pharmacy (by method ${expectedMethod}).`);
  });

  it('falls back to ANY_ENCOUNTER for a method it does not know', () => {
    expect(getDescription('SOMETIMES', [pharmacy])).toBe('Patients in Pharmacy (by method ANY_ENCOUNTER).');
  });

  it('matches the method case sensitively, so a lowercase value falls back to ANY_ENCOUNTER', () => {
    expect(getDescription('first', [pharmacy])).toBe('Patients in Pharmacy (by method ANY_ENCOUNTER).');
  });
});

describe('getQueryDetails', () => {
  it('builds one encounter search row filter from the selected location values', () => {
    const { query } = getQueryDetails('LAST', [pharmacy, isolationWard]);

    expect(query.rowFilters).toHaveLength(1);
    expect(query.rowFilters[0]).toEqual({
      key: 'reporting.library.cohortDefinition.builtIn.encounterSearchAdvanced',
      parameterValues: { locationList: [pharmacy.value, isolationWard.value], timeQualifier: 'LAST' },
      type: 'org.openmrs.module.reporting.dataset.definition.PatientDataSetDefinition',
    });
  });

  it('sends the chosen method through as the time qualifier', () => {
    for (const method of ['FIRST', 'LAST', 'ANY']) {
      const { query } = getQueryDetails(method, [pharmacy]);

      expect(query.rowFilters[0].parameterValues).toEqual({
        locationList: [pharmacy.value],
        timeQualifier: method,
      });
    }
  });

  it('sends an empty location list when nothing is selected', () => {
    const { query } = getQueryDetails('ANY', []);

    expect(query.rowFilters).toHaveLength(1);
    expect(query.rowFilters[0].parameterValues).toEqual({ locationList: [], timeQualifier: 'ANY' });
  });

  it('sends an empty location list when the selection is missing', () => {
    const { query } = getQueryDetails('ANY', missingLocations);

    expect(query.rowFilters[0].parameterValues).toEqual({ locationList: [], timeQualifier: 'ANY' });
  });

  it('keeps the standard patient columns for the results table', () => {
    const { query } = getQueryDetails('ANY', [pharmacy]);

    expect(query.columns.map((column) => column.name)).toEqual([
      'firstname',
      'lastname',
      'gender',
      'age',
      'patientId',
      'identifier',
    ]);
  });

  it('labels the query as a single patient data set filter', () => {
    const { query } = getQueryDetails('ANY', [pharmacy]);

    expect(query.customRowFilterCombination).toBe('1');
    expect(query.type).toBe('org.openmrs.module.reporting.dataset.definition.PatientDataSetDefinition');
  });
});

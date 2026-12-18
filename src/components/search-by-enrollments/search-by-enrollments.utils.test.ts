import { describe, it, expect } from 'vitest';
import { type DropdownValue, type Query } from '../../types';
import { getDescription, getQueryDetails } from './search-by-enrollments.utils';

const hivCare: DropdownValue = {
  id: 0,
  label: 'HIV Care and Treatment',
  value: '64f950e6-1b07-4ac0-8e7e-f3e148f3463f',
};
const hivPrevention: DropdownValue = {
  id: 1,
  label: 'HIV Preventative Services (PEP/PrEP)',
  value: 'ac1bbc45-8c35-49ff-a574-9553ff789527',
};
const pharmacy: DropdownValue = { id: 2, label: 'Pharmacy', value: '8d871afc-c2cc-11de-8d13-0010c6dffd0f' };
const isolationWard: DropdownValue = {
  id: 0,
  label: 'Isolation Ward',
  value: 'ac7d7773-fe9f-11ec-8b9b-0242ac1b0002',
};

// What the form hands over when no date has been picked.
const noDates = {
  enrolledOnOrAfter: '',
  enrolledOnOrBefore: '',
  completedOnOrAfter: '',
  completedOnOrBefore: '',
};

// composeJson declares parameterValues as {}, so read the fields through a local shape.
const parametersOf = (query: Query) =>
  query.rowFilters[0].parameterValues as {
    programs?: string[];
    enrolledOnOrAfter?: string;
    enrolledOnOrBefore?: string;
    completedOnOrAfter?: string;
    completedOnOrBefore?: string;
    locationList?: string[];
  };

describe('getQueryDetails', () => {
  it('builds one patients with enrollment row filter from the selected program and location values', () => {
    const { query } = getQueryDetails({ ...noDates, selectedPrograms: [hivCare], selectedLocations: [pharmacy] });

    expect(query.rowFilters).toHaveLength(1);
    expect(query.rowFilters[0]).toEqual({
      key: 'reporting.library.cohortDefinition.builtIn.patientsWithEnrollment',
      parameterValues: { programs: [hivCare.value], locationList: [pharmacy.value] },
      type: 'org.openmrs.module.reporting.dataset.definition.PatientDataSetDefinition',
    });
  });

  it('sends every selected program value, in the order they were selected', () => {
    const { query } = getQueryDetails({
      ...noDates,
      selectedPrograms: [hivCare, hivPrevention],
      selectedLocations: [pharmacy],
    });

    expect(parametersOf(query).programs).toEqual([hivCare.value, hivPrevention.value]);
  });

  it('sends every selected location value, in the order they were selected', () => {
    const { query } = getQueryDetails({
      ...noDates,
      selectedPrograms: [hivCare],
      selectedLocations: [pharmacy, isolationWard],
    });

    expect(parametersOf(query).locationList).toEqual([pharmacy.value, isolationWard.value]);
  });

  it('adds all four date fields when all four are chosen', () => {
    const { query } = getQueryDetails({
      enrolledOnOrAfter: '2024-01-01',
      enrolledOnOrBefore: '2024-06-30',
      completedOnOrAfter: '2024-02-01',
      completedOnOrBefore: '2024-12-31',
      selectedPrograms: [hivCare],
      selectedLocations: [pharmacy],
    });

    expect(query.rowFilters[0].parameterValues).toEqual({
      programs: [hivCare.value],
      enrolledOnOrAfter: '2024-01-01',
      enrolledOnOrBefore: '2024-06-30',
      completedOnOrAfter: '2024-02-01',
      completedOnOrBefore: '2024-12-31',
      locationList: [pharmacy.value],
    });
  });

  it('leaves out the dates that have not been chosen', () => {
    const { query } = getQueryDetails({
      ...noDates,
      enrolledOnOrAfter: '2024-01-01',
      selectedPrograms: [hivCare],
      selectedLocations: [pharmacy],
    });
    const parameters = parametersOf(query);

    expect(query.rowFilters[0].parameterValues).toEqual({
      programs: [hivCare.value],
      enrolledOnOrAfter: '2024-01-01',
      locationList: [pharmacy.value],
    });
    expect(parameters.enrolledOnOrBefore).toBeUndefined();
    expect(parameters.completedOnOrAfter).toBeUndefined();
    expect(parameters.completedOnOrBefore).toBeUndefined();
  });

  it('keeps the standard patient columns for the results table', () => {
    const { query } = getQueryDetails({ ...noDates, selectedPrograms: [hivCare], selectedLocations: [pharmacy] });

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
    const { query } = getQueryDetails({ ...noDates, selectedPrograms: [hivCare], selectedLocations: [pharmacy] });

    expect(query.customRowFilterCombination).toBe('1');
    expect(query.type).toBe('org.openmrs.module.reporting.dataset.definition.PatientDataSetDefinition');
  });
});

describe('getDescription', () => {
  it('describes a single program by its label', () => {
    const description = getDescription({ ...noDates, selectedPrograms: [hivCare], selectedLocations: [] });

    expect(description).toBe('Patients enrolled in HIV Care and Treatment');
  });

  it('joins several programs with commas, in the order they were selected', () => {
    const description = getDescription({
      ...noDates,
      selectedPrograms: [hivCare, hivPrevention],
      selectedLocations: [],
    });

    expect(description).toBe('Patients enrolled in HIV Care and Treatment, HIV Preventative Services (PEP/PrEP)');
  });

  it('adds the chosen location after the programs', () => {
    const description = getDescription({ ...noDates, selectedPrograms: [hivCare], selectedLocations: [pharmacy] });

    expect(description).toBe('Patients enrolled in HIV Care and Treatment at Pharmacy');
  });

  it('joins several locations with commas, in the order they were selected', () => {
    const description = getDescription({
      ...noDates,
      selectedPrograms: [hivCare, hivPrevention],
      selectedLocations: [pharmacy, isolationWard],
    });

    expect(description).toBe(
      'Patients enrolled in HIV Care and Treatment, HIV Preventative Services (PEP/PrEP) at Pharmacy, Isolation Ward',
    );
  });
});

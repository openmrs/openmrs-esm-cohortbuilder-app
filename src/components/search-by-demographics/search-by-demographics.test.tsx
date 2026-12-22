import React from 'react';
import { vi, describe, it, expect } from 'vitest';
import dayjs from 'dayjs';
import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/react';
import SearchByDemographics from './search-by-demographics.component';
import { getDescription, getQueryDetails } from './search-by-demographics.utils';

const expectedQuery = {
  query: {
    type: 'org.openmrs.module.reporting.dataset.definition.PatientDataSetDefinition',
    columns: [
      {
        name: 'firstname',
        key: 'reporting.library.patientDataDefinition.builtIn.preferredName.givenName',
        type: 'org.openmrs.module.reporting.data.patient.definition.PatientDataDefinition',
      },
      {
        name: 'lastname',
        key: 'reporting.library.patientDataDefinition.builtIn.preferredName.familyName',
        type: 'org.openmrs.module.reporting.data.patient.definition.PatientDataDefinition',
      },
      {
        name: 'gender',
        key: 'reporting.library.patientDataDefinition.builtIn.gender',
        type: 'org.openmrs.module.reporting.data.patient.definition.PatientDataDefinition',
      },
      {
        name: 'age',
        key: 'reporting.library.patientDataDefinition.builtIn.ageOnDate.fullYears',
        type: 'org.openmrs.module.reporting.data.patient.definition.PatientDataDefinition',
      },
      {
        name: 'patientId',
        key: 'reporting.library.patientDataDefinition.builtIn.patientId',
        type: 'org.openmrs.module.reporting.data.patient.definition.PatientDataDefinition',
      },
      {
        name: 'identifier',
        key: 'reporting.library.patientDataDefinition.builtIn.preferredIdentifier.identifier',
        type: 'org.openmrs.module.reporting.data.patient.definition.PatientDataDefinition',
      },
    ],
    rowFilters: [
      {
        key: 'reporting.library.cohortDefinition.builtIn.males',
        type: 'org.openmrs.module.reporting.dataset.definition.PatientDataSetDefinition',
      },
      {
        key: 'reporting.library.cohortDefinition.builtIn.ageRangeOnDate',
        parameterValues: {
          minAge: 10,
          maxAge: 20,
        },
        type: 'org.openmrs.module.reporting.dataset.definition.PatientDataSetDefinition',
      },
      {
        key: 'reporting.library.cohortDefinition.builtIn.diedDuringPeriod',
        parameterValues: {
          endDate: '2022-07-09T17:12:47+05:30',
        },
        type: 'org.openmrs.module.reporting.dataset.definition.PatientDataSetDefinition',
      },
    ],
    customRowFilterCombination: '1 AND 2 AND NOT 3',
  },
};

describe('Test the search by demographics component', () => {
  it('should be able to select input values', async () => {
    const user = userEvent.setup();
    const mockSubmit = vi.fn();

    render(<SearchByDemographics onSubmit={mockSubmit} />);

    await user.click(screen.getByTestId('Male'));
    const minAgeInput = screen.getByTestId('minAge');
    const maxAgeInput = screen.getByTestId('maxAge');

    await user.click(minAgeInput);
    await user.type(minAgeInput, '10');
    await user.click(maxAgeInput);
    await user.type(maxAgeInput, '20');

    const testDate = dayjs();
    expectedQuery.query.rowFilters[2].parameterValues.endDate = testDate.format();

    await user.click(screen.getByTestId('search-btn'));

    // Get the actual call arguments
    const [actualQuery, actualDescription] = mockSubmit.mock.calls[0];

    // Verify the query structure matches expected
    expect(actualQuery.query.type).toBe(expectedQuery.query.type);
    expect(actualQuery.query.columns).toEqual(expectedQuery.query.columns);
    expect(actualQuery.query.customRowFilterCombination).toBe(expectedQuery.query.customRowFilterCombination);

    // Verify the row filter structure matches expected
    expect(actualQuery.query.rowFilters[0].key).toBe(expectedQuery.query.rowFilters[0].key);
    expect(actualQuery.query.rowFilters[0].type).toBe(expectedQuery.query.rowFilters[0].type);
    expect(actualQuery.query.rowFilters[1].parameterValues).toEqual(expectedQuery.query.rowFilters[1].parameterValues);

    // Verify dates are within a reasonable range (5 seconds)
    const actualDate = dayjs(actualQuery.query.rowFilters[2].parameterValues.endDate);
    expect(actualDate.isValid()).toBe(true);
    expect(Math.abs(actualDate.diff(testDate, 'second'))).toBeLessThanOrEqual(5);

    // Verify the description matches
    expect(actualDescription).toBe('Male Patients with ages between 10 and 20 years that are alive');
  });

  it('goes back to every default on Reset', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-17T15:30:00Z'));
    const user = userEvent.setup();
    const untouchedSubmit = vi.fn();
    const { unmount } = render(<SearchByDemographics onSubmit={untouchedSubmit} />);
    await user.click(screen.getByTestId('search-btn'));
    unmount();

    const mockSubmit = vi.fn();
    render(<SearchByDemographics onSubmit={mockSubmit} />);
    await user.click(screen.getByRole('tab', { name: 'Female' }));
    await user.click(screen.getByRole('tab', { name: 'Dead' }));
    await user.type(screen.getByTestId('minAge'), '15');
    await user.click(screen.getByTestId('reset-btn'));

    expect(screen.getByRole('tab', { name: 'All' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Alive' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('minAge')).toHaveValue(null);
    expect(screen.getByTestId('maxAge')).toHaveValue(null);
    await user.click(screen.getByTestId('search-btn'));
    expect(mockSubmit.mock.calls[0]).toEqual(untouchedSubmit.mock.calls[0]);
    vi.useRealTimers();
  });

  it('leaves the age fields empty, not 0, when they are cleared', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-17T15:30:00Z'));
    const user = userEvent.setup();
    const untouchedSubmit = vi.fn();
    const { unmount } = render(<SearchByDemographics onSubmit={untouchedSubmit} />);
    await user.click(screen.getByTestId('search-btn'));
    unmount();

    const mockSubmit = vi.fn();
    render(<SearchByDemographics onSubmit={mockSubmit} />);

    for (const testId of ['minAge', 'maxAge']) {
      const input = screen.getByTestId(testId);
      expect(input).toHaveValue(null);

      await user.type(input, '15');
      await user.clear(input);
      expect(input).toHaveValue(null);
    }

    await user.click(screen.getByTestId('search-btn'));
    expect(mockSubmit.mock.calls[0]).toEqual(untouchedSubmit.mock.calls[0]);
    vi.useRealTimers();
  });
});

const baseDemographics = {
  gender: 'all',
  minAge: '' as const,
  maxAge: '' as const,
  birthDayStartDate: '',
  birthDayEndDate: '',
  livingStatus: '',
};

describe('searching by an age of 0', () => {
  const ageFilter = (query, key: string) =>
    query.rowFilters.find((filter) => filter.key === `reporting.library.cohortDefinition.builtIn.${key}`);

  it('finds babies under a year old with a maximum age of 0', async () => {
    const user = userEvent.setup();
    const mockSubmit = vi.fn();
    render(<SearchByDemographics onSubmit={mockSubmit} />);

    await user.type(screen.getByTestId('maxAge'), '0');
    await user.click(screen.getByTestId('search-btn'));

    const [{ query }, description] = mockSubmit.mock.calls[0];
    expect(ageFilter(query, 'upToAgeOnDate').parameterValues).toEqual({ maxAge: 0 });
    expect(query.customRowFilterCombination).toBe('1 AND NOT 2');
    expect(description).toBe('All Patients with maximum age of 0 years that are alive');
  });

  it('accepts a minimum age of 0 and explains why a negative one is invalid', async () => {
    const user = userEvent.setup();
    render(<SearchByDemographics onSubmit={vi.fn()} />);
    const minAgeInput = screen.getByTestId('minAge');

    await user.type(minAgeInput, '0');
    expect(screen.queryByText("The age can't be less than 0")).not.toBeInTheDocument();

    await user.clear(minAgeInput);
    await user.type(minAgeInput, '-1');
    expect(screen.getByText("The age can't be less than 0")).toBeInTheDocument();
  });

  it('keeps a minimum age of 0 in an age range', () => {
    const { query } = getQueryDetails({ ...baseDemographics, minAge: 0, maxAge: 2 });

    expect(ageFilter(query, 'ageRangeOnDate').parameterValues).toEqual({ minAge: 0, maxAge: 2 });
    expect(getDescription({ ...baseDemographics, minAge: 0, maxAge: 2 })).toBe(
      'All Patients with ages between 0 and 2 years',
    );
  });

  it('searches every age when both age fields are empty', () => {
    const { query } = getQueryDetails(baseDemographics);

    expect(query.rowFilters.map((filter) => filter.key)).toEqual([
      'reporting.library.cohortDefinition.builtIn.diedDuringPeriod',
    ]);
    expect(getDescription(baseDemographics)).toBe('All Patients');
  });
});

describe('getDescription birth date formatting', () => {
  it('formats both birth dates when start and end dates are set', () => {
    const description = getDescription({
      ...baseDemographics,
      birthDayStartDate: dayjs(new Date(2023, 0, 9)).format(),
      birthDayEndDate: dayjs(new Date(2023, 0, 15)).format(),
    });

    expect(description).toBe('All Patients and birthdate between 9/1/2023 and 15/1/2023');
  });

  it('formats correctly when only birthDayStartDate is set', () => {
    const description = getDescription({
      ...baseDemographics,
      birthDayStartDate: dayjs(new Date(2023, 0, 9)).format(),
    });

    expect(description).toBe('All Patients and born on or after 9/1/2023');
  });

  it('formats correctly when only birthDayEndDate is set', () => {
    const description = getDescription({
      ...baseDemographics,
      birthDayEndDate: dayjs(new Date(2023, 0, 15)).format(),
    });

    expect(description).toBe('All Patients and born on or before 15/1/2023');
  });
});

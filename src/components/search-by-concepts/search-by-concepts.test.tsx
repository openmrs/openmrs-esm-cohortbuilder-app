import React from 'react';
import { vi, describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { type Concept } from '../../types';
import { getConcepts } from './search-concept/search-concept.resource';
import SearchByConcepts from './search-by-concepts.component';

const mockGetConcepts = vi.mocked(getConcepts);

vi.mock('./search-concept/search-concept.resource.ts', () => ({
  getConcepts: vi.fn().mockImplementation((searchTerm) => {
    if (searchTerm === 'blood sugar') {
      return Promise.resolve(concepts);
    }
    return Promise.resolve([]);
  }),
}));

const createExpectedQuery = (date: dayjs.Dayjs) => ({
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
        key: 'reporting.library.cohortDefinition.builtIn.numericObsSearchAdvanced',
        parameterValues: {
          onOrAfter: date.format(),
          operator1: 'LESS_THAN',
          question: '2a08da66-f326-4cac-b4cc-6efd68333847',
          timeModifier: 'ANY',
        },
        type: 'org.openmrs.module.reporting.dataset.definition.PatientDataSetDefinition',
      },
    ],
    customRowFilterCombination: '1',
  },
});

const concepts: Concept[] = [
  {
    uuid: '1000AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
    units: '',
    answers: [],
    hl7Abbrev: 'ZZ',
    name: 'Whole blood sample',
    description: 'Blood samples not seperated into subtypes',
    datatype: {
      uuid: '8d4a4c94-c2cc-11de-8d13-0010c6dffd0f',
      name: 'N/A',
      description: 'Not associated with a datatype (e.g., term answers, sets)',
      hl7Abbreviation: 'ZZ',
    },
  },
  {
    uuid: '2a08da66-f326-4cac-b4cc-6efd68333847',
    units: 'mg/dl',
    answers: [],
    hl7Abbrev: 'NM',
    name: 'BLOOD SUGAR',
    description: 'Laboratory measurement of the glucose level in the blood.',
    datatype: {
      uuid: '8d4a4488-c2cc-11de-8d13-0010c6dffd0f',
      name: 'Numeric',
      description: 'Numeric value, including integer or float (e.g., creatinine, weight)',
      hl7Abbreviation: 'NM',
    },
  },
];

describe('Test the search by concept component', () => {
  it('should be able to select input values', async () => {
    const user = userEvent.setup();
    const mockSubmit = vi.fn();
    const testDate = dayjs().subtract(15, 'days').subtract(4, 'months');

    render(<SearchByConcepts onSubmit={mockSubmit} />);

    const searchInput = screen.getByPlaceholderText('Search Concepts');
    const lastDaysInput = screen.getByTestId('last-days');
    const lastMonthsInput = screen.getByTestId('last-months');

    await user.click(searchInput);
    await user.type(searchInput, 'blood sugar');

    await waitFor(() => {
      expect(mockGetConcepts).toBeCalledWith('blood sugar');
    });

    await waitFor(() => {
      expect(screen.getByText('BLOOD SUGAR')).toBeInTheDocument();
    });

    await user.click(screen.getByText('BLOOD SUGAR'));
    await user.click(lastDaysInput);
    await user.clear(lastDaysInput);
    await user.type(lastDaysInput, '15');
    await user.click(lastMonthsInput);
    await user.clear(lastMonthsInput);
    await user.type(lastMonthsInput, '4');
    await user.click(screen.getByText('Any'));
    await user.click(screen.getByTestId('search-btn'));

    // Verify the mock was called
    expect(mockSubmit).toHaveBeenCalled();

    // Get the actual call arguments
    const [actualQuery, actualDescription] = mockSubmit.mock.calls[0];

    // Verify the query structure matches expected
    const expectedQuery = createExpectedQuery(testDate);
    expect(actualQuery.query.type).toBe(expectedQuery.query.type);
    expect(actualQuery.query.columns).toEqual(expectedQuery.query.columns);
    expect(actualQuery.query.customRowFilterCombination).toBe(expectedQuery.query.customRowFilterCombination);

    // Verify the row filter structure matches expected
    expect(actualQuery.query.rowFilters[0].key).toBe(expectedQuery.query.rowFilters[0].key);
    expect(actualQuery.query.rowFilters[0].type).toBe(expectedQuery.query.rowFilters[0].type);
    expect(actualQuery.query.rowFilters[0].parameterValues.operator1).toBe(
      expectedQuery.query.rowFilters[0].parameterValues.operator1,
    );
    expect(actualQuery.query.rowFilters[0].parameterValues.question).toBe(
      expectedQuery.query.rowFilters[0].parameterValues.question,
    );
    expect(actualQuery.query.rowFilters[0].parameterValues.timeModifier).toBe(
      expectedQuery.query.rowFilters[0].parameterValues.timeModifier,
    );

    // "Within the last" sets the start of the period (onOrAfter), not the end
    const { onOrAfter, onOrBefore } = actualQuery.query.rowFilters[0].parameterValues;
    expect(onOrBefore).toBeUndefined();
    const actualDate = dayjs(onOrAfter);
    expect(actualDate.isValid()).toBe(true);
    // Verify the date is approximately correct (within 5 seconds)
    expect(Math.abs(actualDate.diff(testDate, 'second'))).toBeLessThanOrEqual(5);

    // Verify the description format
    expect(actualDescription).toMatch(/^Patients with ANY BLOOD SUGAR\s+since\s+\d{1,2}\/\d{1,2}\/\d{4}$/);
  });

  it.each([
    ['Whole blood sample', 'Patients who have these observations', 'Patients who do not have these observations', 'NO'],
    ['BLOOD SUGAR', 'Any', 'Lowest', 'MIN'],
  ])(
    'shows and searches with the first time modifier again after Reset, for %s',
    async (conceptName, firstOption, otherOption) => {
      const user = userEvent.setup();
      const mockSubmit = vi.fn();
      render(<SearchByConcepts onSubmit={mockSubmit} />);
      const pickConcept = async () => {
        await user.type(screen.getByPlaceholderText('Search Concepts'), 'blood sugar');
        await user.click(await screen.findByText(conceptName));
      };

      await pickConcept();
      await user.click(screen.getByTitle(firstOption));
      await user.click(screen.getByText(otherOption));
      await user.click(screen.getByTestId('reset-btn'));
      await pickConcept();

      expect(screen.getByTitle(firstOption)).toBeInTheDocument();
      expect(screen.queryByTitle(otherOption)).not.toBeInTheDocument();
      await user.click(screen.getByTestId('search-btn'));
      expect(mockSubmit.mock.calls[0][0].query.rowFilters[0].parameterValues.timeModifier).toBe('ANY');
    },
  );

  it.each([
    ['ST', 'textObsSearchAdvanced'],
    ['DT', 'dateObsSearchAdvanced'],
    ['TS', 'dateObsSearchAdvanced'],
    ['TM', 'dateObsSearchAdvanced'],
  ])('searches a concept of datatype %s with %s', async (hl7Abbrev, definition) => {
    const user = userEvent.setup();
    const mockSubmit = vi.fn();
    const defaultGetConcepts = mockGetConcepts.getMockImplementation();
    mockGetConcepts.mockImplementation(() => Promise.resolve([{ ...concepts[0], hl7Abbrev, name: 'Some concept' }]));
    try {
      render(<SearchByConcepts onSubmit={mockSubmit} />);

      await user.type(screen.getByPlaceholderText('Search Concepts'), 'some concept');
      await user.click(await screen.findByText('Some concept'));
      await user.click(screen.getByTestId('search-btn'));
    } finally {
      mockGetConcepts.mockImplementation(defaultGetConcepts);
    }

    expect(mockSubmit.mock.calls[0][0].query.rowFilters[0].key).toBe(
      `reporting.library.cohortDefinition.builtIn.${definition}`,
    );
  });

  it('shows the first time modifier again on Reset before a concept is picked again', async () => {
    const user = userEvent.setup();
    render(<SearchByConcepts onSubmit={vi.fn()} />);

    await user.click(screen.getByTitle('Patients who have these observations'));
    await user.click(screen.getByText('Patients who do not have these observations'));
    await user.click(screen.getByTestId('reset-btn'));

    expect(screen.getByTitle('Patients who have these observations')).toBeInTheDocument();
  });

  it.each([
    ['=', 'EQUAL'],
    ['>', 'GREATER_THAN'],
  ])('searches a numeric concept for the value 0 with %s', async (operatorLabel, operator1) => {
    const user = userEvent.setup();
    const mockSubmit = vi.fn();
    render(<SearchByConcepts onSubmit={mockSubmit} />);

    await user.type(screen.getByPlaceholderText('Search Concepts'), 'blood sugar');
    await user.click(await screen.findByText('BLOOD SUGAR'));
    await user.click(screen.getByText(operatorLabel));
    const valueInput = screen.getByRole('spinbutton', { name: /enter a value in/i });
    await user.clear(valueInput);
    await user.type(valueInput, '0');
    await user.click(screen.getByTestId('search-btn'));

    expect(mockSubmit.mock.calls[0][0].query.rowFilters[0].parameterValues).toEqual({
      question: concepts[1].uuid,
      operator1,
      value1: '0',
      timeModifier: 'ANY',
    });
  });

  it('leaves the months and days fields empty, not 0, when they are cleared', async () => {
    const user = userEvent.setup();
    render(<SearchByConcepts onSubmit={vi.fn()} />);

    for (const testId of ['last-months', 'last-days']) {
      const input = screen.getByTestId(testId);
      expect(input).toHaveValue(null);

      await user.type(input, '3');
      await user.clear(input);
      expect(input).toHaveValue(null);

      await user.type(input, '5');
      expect(input).toHaveValue(5);
    }
  });

  it('empties the months and days fields on Reset', async () => {
    const user = userEvent.setup();
    render(<SearchByConcepts onSubmit={vi.fn()} />);

    await user.type(screen.getByTestId('last-months'), '4');
    await user.type(screen.getByTestId('last-days'), '15');
    await user.click(screen.getByTestId('reset-btn'));

    expect(screen.getByTestId('last-months')).toHaveValue(null);
    expect(screen.getByTestId('last-days')).toHaveValue(null);
  });

  it('starts a numeric concept with an empty value and searches without one until a value is entered', async () => {
    const user = userEvent.setup();
    const mockSubmit = vi.fn();
    render(<SearchByConcepts onSubmit={mockSubmit} />);

    await user.type(screen.getByPlaceholderText('Search Concepts'), 'blood sugar');
    await user.click(await screen.findByText('BLOOD SUGAR'));

    expect(screen.getByRole('spinbutton', { name: /enter a value in/i })).toHaveValue(null);
    await user.click(screen.getByTestId('search-btn'));
    expect(mockSubmit.mock.calls[0][0].query.rowFilters[0].parameterValues).not.toHaveProperty('value1');
  });

  it('searches only with what is shown after switching from a numeric to a coded concept', async () => {
    const user = userEvent.setup();
    const mockSubmit = vi.fn();
    render(<SearchByConcepts onSubmit={mockSubmit} />);
    const searchInput = screen.getByPlaceholderText('Search Concepts');

    await user.type(searchInput, 'blood sugar');
    await user.click(await screen.findByText('BLOOD SUGAR'));
    await user.click(screen.getByTitle('Any'));
    await user.click(screen.getByText('Highest'));
    await user.click(screen.getByText('>='));
    await user.type(screen.getByRole('spinbutton', { name: /enter a value in/i }), '5');
    await user.clear(searchInput);
    await user.type(searchInput, 'blood sugar');
    await user.click(await screen.findByText('Whole blood sample'));
    await user.click(screen.getByTestId('search-btn'));

    expect(mockSubmit.mock.calls[0][0].query.rowFilters[0].parameterValues).toEqual({
      question: concepts[0].uuid,
      timeModifier: 'ANY',
    });
  });
});

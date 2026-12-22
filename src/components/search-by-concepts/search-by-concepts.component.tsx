import React, { useState } from 'react';
import { Column, Dropdown, NumberInput, Switch, ContentSwitcher } from '@carbon/react';
import { useTranslation } from 'react-i18next';
import dayjs from 'dayjs';
import { composeJson, queryDescriptionBuilder } from '../../cohort-builder.utils';
import type { Concept, SearchByProps } from '../../types';
import { SearchConcept } from './search-concept/search-concept.component';
import SearchButtonSet from '../search-button-set/search-button-set';
import SearchDatePicker from '../search-date-picker/search-date-picker';
import styles from './search-by-concepts.style.scss';

const operators = [
  {
    id: 0,
    label: '<',
    value: 'LESS_THAN',
  },
  {
    id: 1,
    label: '<=',
    value: 'LESS_EQUAL',
  },
  {
    id: 2,
    label: '=',
    value: 'EQUAL',
  },
  {
    id: 3,
    label: '>=',
    value: 'GREATER_EQUAL',
  },
  {
    id: 4,
    label: '>',
    value: 'GREATER_THAN',
  },
];

interface Observation {
  timeModifier: string;
  question: string;
  operator1: string;
  modifier: string;
  onOrBefore: string;
  onOrAfter: string;
  value1: string;
}

const types = {
  CWE: 'codedObsSearchAdvanced',
  NM: 'numericObsSearchAdvanced',
  DT: 'dateObsSearchAdvanced',
  TS: 'dateObsSearchAdvanced',
  TM: 'dateObsSearchAdvanced',
  ST: 'textObsSearchAdvanced',
  ZZ: 'codedObsSearchAdvanced',
  BIT: 'codedObsSearchAdvanced',
};

const SearchByConcepts: React.FC<SearchByProps> = ({ onSubmit }) => {
  const { t } = useTranslation();
  const [concept, setConcept] = useState<Concept | null>(null);
  const [lastDays, setLastDays] = useState<number | ''>('');
  const [lastMonths, setLastMonths] = useState<number | ''>('');
  // Empty until a value is entered, so that a search for 0 keeps its value.
  const [operatorValue, setOperatorValue] = useState<number | ''>('');
  const [operator, setOperator] = useState('LESS_THAN');
  const [timeModifier, setTimeModifier] = useState('ANY');
  const [onOrAfter, setOnOrAfter] = useState('');
  const [onOrBefore, setOnOrBefore] = useState('');
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const observationOptions = [
    {
      id: 'option-0',
      label: t('haveObservations', 'Patients who have these observations'),
      value: 'ANY',
    },
    {
      id: 'option-1',
      label: t('haveNoObservations', 'Patients who do not have these observations'),
      value: 'NO',
    },
  ];

  const whichObservation = [
    {
      id: 'option-0',
      label: t('any', 'Any'),
      value: 'ANY',
    },
    {
      id: 'option-1',
      label: t('none', 'None'),
      value: 'NO',
    },
    {
      id: 'option-2',
      label: t('earliest', 'Earliest'),
      value: 'FIRST',
    },
    {
      id: 'option-3',
      label: t('recent', 'Most Recent'),
      value: 'LAST',
    },
    {
      id: 'option-4',
      label: t('lowest', 'Lowest'),
      value: 'MIN',
    },
    {
      id: 'option-5',
      label: t('highest', 'Highest'),
      value: 'MAX',
    },
    {
      id: 'option-6',
      label: t('average', 'Average'),
      value: 'AVG',
    },
  ];

  // A numeric concept has its own time modifiers and an operator and value. Only what is shown is searched,
  // so a modifier the shown list doesn't have falls back to its first, Any.
  const isNumeric = concept?.hl7Abbrev === 'NM';
  const timeModifierOptions = isNumeric ? whichObservation : observationOptions;
  const shownTimeModifier = timeModifierOptions.find(({ value }) => value === timeModifier) ?? timeModifierOptions[0];

  const handleReset = () => {
    setConcept(null);
    setLastDays('');
    setSearchText('');
    setOnOrAfter('');
    setOnOrBefore('');
    setLastMonths('');
    setOperatorValue('');
    setOperator('LESS_THAN');
    setTimeModifier('ANY');
  };

  // "Within the last" is the start of the period, so it maps to onOrAfter.
  const getOnOrAfter = () => {
    const days = Number(lastDays);
    const months = Number(lastMonths);
    if (days > 0 || months > 0) {
      return dayjs().subtract(days, 'days').subtract(months, 'months').format();
    }
  };

  const handleSubmit = async () => {
    if (!concept) {
      return;
    }
    setIsLoading(true);
    const observations: Observation = {
      modifier: '',
      operator1: isNumeric ? operator : '',
      value1: isNumeric && operatorValue !== '' ? operatorValue.toString() : '',
      question: concept.uuid,
      onOrBefore,
      onOrAfter: getOnOrAfter() || onOrAfter,
      timeModifier: shownTimeModifier.value,
    };
    const dataType = types[concept.hl7Abbrev];
    const params = { [dataType]: [] };
    Object.keys(observations).forEach((key) => {
      if (observations[key] !== '') {
        params[dataType].push({
          name: key === 'modifier' ? (['CWE', 'TS'].includes(concept.hl7Abbrev) ? 'values' : 'value1') : key,
          value:
            key === 'modifier' && ['CWE', 'TS'].includes(concept.hl7Abbrev) ? [observations[key]] : observations[key],
        });
      }
    });
    await onSubmit(composeJson(params), queryDescriptionBuilder(observations, concept.name));
    setIsLoading(false);
  };

  return (
    <>
      <div>
        <SearchConcept
          setConcept={setConcept}
          concept={concept}
          searchText={searchText}
          setSearchText={setSearchText}
        />
        {isNumeric ? (
          <>
            <Column className={styles.column}>
              <div style={{ display: 'flex' }}>
                <div className={styles.multipleInputs}>
                  <p style={{ paddingRight: 20 }}>{t('whatObservations', 'What observations')}</p>
                  <Dropdown
                    id="timeModifier"
                    onChange={(data) => setTimeModifier(data.selectedItem.value)}
                    selectedItem={shownTimeModifier}
                    items={whichObservation}
                    className={styles.timeModifier}
                    label=""
                    titleText=""
                  />
                </div>
              </div>
            </Column>
            <Column className={styles.column}>
              <p className={styles.value}>{t('whatValues', 'What values')}</p>
              <div className={styles.whatValuesInputs}>
                <div className={styles.operators}>
                  <ContentSwitcher
                    selectedIndex={operators.findIndex(({ value }) => value === operator)}
                    className={styles.contentSwitcher}
                    size="lg"
                    onChange={({ index }) => setOperator(operators[index].value)}
                  >
                    {operators.map((operator) => (
                      <Switch key={operator.id} name={operator.value} text={operator.label} />
                    ))}
                  </ContentSwitcher>
                </div>
                <div className={styles.multipleInputs}>
                  <NumberInput
                    allowEmpty
                    hideSteppers
                    id="operator-value"
                    invalidText={t('numberIsNotValid', 'Number is not valid')}
                    label={t('valueIn', 'Enter a value in ') + concept.units}
                    min={0}
                    size="sm"
                    value={operatorValue}
                    onChange={(event, { value }) => setOperatorValue(value === '' ? '' : Number(value))}
                  />
                </div>
              </div>
            </Column>
          </>
        ) : (
          <Column className={styles.column}>
            <Dropdown
              id="timeModifier"
              data-testid="timeModifier"
              onChange={(data) => setTimeModifier(data.selectedItem.value)}
              selectedItem={shownTimeModifier}
              items={observationOptions}
              label=""
              titleText=""
            />
          </Column>
        )}
        <Column className={styles.dateRange}>
          <Column>
            <NumberInput
              allowEmpty
              hideSteppers
              id="last-months"
              data-testid="last-months"
              label={t('withinTheLast', 'Within the last months')}
              invalidText={t('numberIsNotValid', 'Number is not valid')}
              min={0}
              value={lastMonths}
              onChange={(event, { value }) => setLastMonths(value === '' ? '' : Number(value))}
            />
          </Column>
          <Column>
            <NumberInput
              allowEmpty
              hideSteppers
              label={t('lastDays', 'and / or days')}
              id="last-days"
              data-testid="last-days"
              invalidText={t('numberIsNotValid', 'Number is not valid')}
              min={0}
              value={lastDays}
              onChange={(event, { value }) => setLastDays(value === '' ? '' : Number(value))}
            />
          </Column>
        </Column>
        <div className={styles.dateRange}>
          <Column>
            <SearchDatePicker
              id="startDate"
              labelText={t('dateRange', 'Date range start date')}
              value={onOrAfter}
              onChange={setOnOrAfter}
            />
          </Column>
          <Column>
            <SearchDatePicker
              id="endDate"
              labelText={t('endDate', 'End date')}
              value={onOrBefore}
              onChange={setOnOrBefore}
            />
          </Column>
        </div>
      </div>
      <SearchButtonSet isLoading={isLoading} onHandleSubmit={handleSubmit} onHandleReset={handleReset} />
    </>
  );
};

export default SearchByConcepts;

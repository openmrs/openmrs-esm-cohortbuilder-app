import React, { useState } from 'react';
import classNames from 'classnames';
import { Column, ContentSwitcher, NumberInput, Switch } from '@carbon/react';
import { useTranslation } from 'react-i18next';
import { type SearchByProps } from '../../types';
import { getDescription, getQueryDetails } from './search-by-demographics.utils';
import SearchButtonSet from '../search-button-set/search-button-set';
import SearchDatePicker from '../search-date-picker/search-date-picker';
import styles from './search-by-demographics.style.scss';

const SearchByDemographics: React.FC<SearchByProps> = ({ onSubmit }) => {
  const { t } = useTranslation();
  const [livingStatus, setLivingStatus] = useState('alive');
  const [gender, setGender] = useState('all');
  const [birthDayStartDate, setBirthDayStartDate] = useState('');
  const [birthDayEndDate, setBirthDayEndDate] = useState('');
  const [minAge, setMinAge] = useState<number | ''>('');
  const [maxAge, setMaxAge] = useState<number | ''>('');
  const [isLoading, setIsLoading] = useState(false);

  const genders = [
    {
      id: 0,
      label: t('all', 'All'),
      value: 'all',
    },
    {
      id: 1,
      label: t('males', 'Male'),
      value: 'males',
    },
    {
      id: 3,
      label: t('females', 'Female'),
      value: 'females',
    },
  ];

  const livingStatuses = [
    {
      id: 0,
      label: t('alive', 'Alive'),
      value: 'alive',
    },
    {
      id: 1,
      label: t('dead', 'Dead'),
      value: 'dead',
    },
  ];

  const reset = () => {
    setGender('all');
    setLivingStatus('alive');
    setMaxAge('');
    setMinAge('');
    setBirthDayEndDate('');
    setBirthDayStartDate('');
  };

  const submit = async () => {
    setIsLoading(true);
    const demographics = {
      gender,
      minAge,
      maxAge,
      birthDayStartDate,
      birthDayEndDate,
      livingStatus,
    };
    await onSubmit(getQueryDetails(demographics), getDescription(demographics));
    setIsLoading(false);
  };

  return (
    <>
      <Column>
        <p className={classNames(styles.text, styles.genderTitle)}>{t('gender', 'Gender')}</p>
        <div className={styles.genderContainer}>
          <div className={styles.switch}>
            <ContentSwitcher
              selectedIndex={genders.findIndex(({ value }) => value === gender)}
              className={styles.contentSwitcher}
              size="lg"
              onChange={({ index }) => setGender(genders[index].value)}
            >
              {genders.map((gender) => (
                <Switch data-testid={gender.label} key={gender.id} name={gender.value} text={gender.label} />
              ))}
            </ContentSwitcher>
          </div>
          <div className={styles.switch}>
            <ContentSwitcher
              selectedIndex={livingStatuses.findIndex(({ value }) => value === livingStatus)}
              className={styles.contentSwitcher}
              size="lg"
              onChange={({ index }) => setLivingStatus(livingStatuses[index].value)}
            >
              {livingStatuses.map((livingStatus) => (
                <Switch key={livingStatus.id} name={livingStatus.value} text={livingStatus.label} />
              ))}
            </ContentSwitcher>
          </div>
        </div>
      </Column>
      <div className={styles.column}>
        <Column className={styles.age}>
          <Column>
            <NumberInput
              allowEmpty
              data-testid="minAge"
              hideSteppers
              id="minAge"
              invalidText={t('minAgeIsNotValid', 'The age must be greater than 0')}
              label={t('ageBetween', 'Age between')}
              min={0}
              onChange={(event, { value }) => setMinAge(value === '' ? '' : Number(value))}
              value={minAge}
            />
          </Column>
          <Column>
            <NumberInput
              allowEmpty
              data-testid="maxAge"
              hideSteppers
              id="maxAge"
              invalidText={t('maxAgeIsNotValid', 'The age must be less than 200')}
              label={t('and', 'and')}
              max={200}
              min={0}
              onChange={(event, { value }) => setMaxAge(value === '' ? '' : Number(value))}
              value={maxAge}
            />
          </Column>
        </Column>
      </div>
      <div className={styles.column}>
        <Column>
          <SearchDatePicker
            id="startDate"
            labelText={t('birthDate', 'Birth date between')}
            value={birthDayStartDate}
            onChange={setBirthDayStartDate}
          />
        </Column>
        <Column>
          <SearchDatePicker
            id="endDate"
            labelText={t('and', 'and')}
            value={birthDayEndDate}
            onChange={setBirthDayEndDate}
          />
        </Column>
      </div>
      <SearchButtonSet isLoading={isLoading} onHandleSubmit={submit} onHandleReset={reset} />
    </>
  );
};

export default SearchByDemographics;

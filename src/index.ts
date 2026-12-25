import { getAsyncLifecycle, getSyncLifecycle } from '@openmrs/esm-framework';
import cohortBuilderAdminPageCardLinkComponent from './cohort-builder-admin-link.component';

const moduleName = '@openmrs/esm-cohort-builder-app';

const options = {
  featureName: 'cohort-builder',
  moduleName,
};

export const importTranslation = require.context('../translations', false, /.json$/, 'lazy');

export function startupApp() {}

export const cohortBuilder = getAsyncLifecycle(() => import('./cohort-builder.component'), options);

export const cohortBuilderAdminPageCardLink = getSyncLifecycle(cohortBuilderAdminPageCardLinkComponent, options);

export const clearItemFromSearchHistoryModal = getAsyncLifecycle(
  () => import('./components/search-history/search-history-options/clear-item-from-search-history.modal'),
  options,
);

export const clearSearchHistoryModal = getAsyncLifecycle(
  () => import('./components/search-history/search-history-options/clear-search-history.modal'),
  options,
);

export const deleteCohortModal = getAsyncLifecycle(
  () => import('./components/saved-cohorts/saved-cohorts-options/delete-cohort.modal'),
  options,
);

export const deleteQueryModal = getAsyncLifecycle(
  () => import('./components/saved-queries/saved-queries-options/delete-query.modal'),
  options,
);

export const saveCohortModal = getAsyncLifecycle(
  () => import('./components/search-history/search-history-options/save-cohort.modal'),
  options,
);

export const saveQueryModal = getAsyncLifecycle(
  () => import('./components/search-history/search-history-options/save-query.modal'),
  options,
);

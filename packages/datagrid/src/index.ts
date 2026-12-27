/**
 * @gridwise/react — an AG Grid-style data grid for React.
 *
 * Main entry: the `DataGrid` component, theming, locales, storage adapters and
 * every public type. Import `@gridwise/react/styles.css` once in your app.
 */
export { DataGrid } from './DataGrid';
export { useDataGrid } from './core/useDataGrid';
export type { DataGridInstance, GridActions, DataState, UseDataGridOptions } from './core/useDataGrid';
export type * from './publicTypes';

export { DataGridThemeProvider } from './theme/ThemeProvider';
export { themes, defaultTheme, materialTheme, antdTheme, bootstrapTheme, chakraTheme, shadcnTheme } from '@gridwise/core';
export type { ThemeName } from '@gridwise/core';
export { defaultDensity } from '@gridwise/core';
export type { GridTokens, DensityTokens, ThemeOverrides } from '@gridwise/core';

export { ar, de, en, es, fr, ja } from '@gridwise/core';
export { mergeLocale } from '@gridwise/core';

export { localStorageAdapter, sessionStorageAdapter, noopStorageAdapter, memoryStorageAdapter } from '@gridwise/core';
export { CONFIG_VERSION, configsEqual } from '@gridwise/core';

export { defaultHotkeys } from '@gridwise/core';
export { aggregations } from '@gridwise/core';
export type { TextFilterValue, NumberFilterValue, DateFilterValue, SetFilterValue, ColumnFilterValue, FilterJoin, TextFilterCondition, NumberFilterCondition, DateFilterCondition, DateFilterPreset } from '@gridwise/core';
export { matchFilter } from '@gridwise/core';
export { TREE_COLUMN_ID } from '@gridwise/core';

export type * from './types';


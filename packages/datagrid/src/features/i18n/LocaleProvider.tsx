'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { en, mergeLocale, type GridLocale } from '@gridwise/core';

const LocaleContext = createContext<GridLocale>(en);

export function LocaleProvider({ locale, children }: { locale?: Partial<GridLocale>; children: ReactNode }) {
  const value = useMemo(() => mergeLocale(locale), [locale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): GridLocale {
  return useContext(LocaleContext);
}

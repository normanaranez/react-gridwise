'use client';
import { useId, useState, type KeyboardEvent } from 'react';
import { useDebouncedCallback } from '@tanstack/react-pacer';
import type { SidebarOptions, SidebarTab } from '../../types';
import { useGridUi } from '../GridContext';
import { SidebarTree } from './SidebarTree';
import { FiltersPanel } from './FiltersPanel';
import { ViewsPanel } from './ViewsPanel';
import { RowGroupsSection } from './RowGroupsSection';
import { inputClass } from '../../features/filter/filters/shared';
import { IconClose, IconColumns, IconFilter, IconViews } from '../Icons';

const icons = { columns: IconColumns, filters: IconFilter, views: IconViews } satisfies Record<SidebarTab, unknown>;

/**
 * AG Grid-style sidebar: a vertical strip with a button per tool panel (Columns, Filters, Views), always
 * shown, and the open panel beside it. A button opens its panel; the open panel's button closes it.
 * Which panel is open is session state; the config only stores whether the sidebar is open.
 */
export function ColumnsSidebar({
  options,
  tabs,
  open,
  tab,
  onTabChange: setTab,
  returnFocus,
}: {
  options: SidebarOptions;
  tabs: SidebarTab[];
  open: boolean;
  /** The panel to show (the grid keeps it, so `ref.openSidebar(tab)` can choose it). */
  tab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  /** Where focus goes when the panel closes and there is no button strip to return to. */
  returnFocus: () => HTMLElement | null;
}) {
  const { props: uiProps, grid, classNames } = useGridUi();
  const t = grid.locale;
  const uid = useId();
  const buttons = options.buttons !== false;
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const debounced = useDebouncedCallback((v: string) => setSearch(v), { wait: 200 });
  const labels: Record<SidebarTab, string> = { columns: t.columns, filters: t.filters, views: t.views };
  const start = options.position === 'left';
  const tabId = (id: SidebarTab) => `${uid}-tab-${id}`;
  const panelId = `${uid}-panel`;

  const choose = (id: SidebarTab) => {
    if (open && tab === id) {
      grid.actions.toggleSidebar(false);
      return;
    }
    setTab(id);
    if (!open) grid.actions.toggleSidebar(true);
  };
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = tabs.indexOf(tab);
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : step ? (i + step + tabs.length) % tabs.length : -1;
    if (to < 0) return;
    e.preventDefault();
    const next = tabs[to] as SidebarTab;
    // Moving selects the panel to show; a closed sidebar stays closed until Enter, Space or a click.
    setTab(next);
    (e.currentTarget.parentElement?.querySelector(`#${CSS.escape(tabId(next))}`) as HTMLElement | null)?.focus();
  };

  const strip = buttons ? (
    <div
      role="tablist"
      aria-label={t.columns}
      aria-orientation="vertical"
      data-dg-sidebar-strip=""
      className={`flex w-9 shrink-0 flex-col gap-1 bg-dg-header py-2 ${start ? 'border-e' : 'border-s'} border-dg-border`}
    >
      {tabs.map((id) => {
        const Icon = icons[id];
        const active = open && tab === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            id={tabId(id)}
            aria-selected={active}
            aria-controls={active ? panelId : undefined}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => choose(id)}
            onKeyDown={onTabKey}
            title={labels[id]}
            className={`flex flex-col items-center gap-2 py-3 text-xs ${start ? 'border-e-2' : 'border-s-2'} ${
              active ? 'border-dg-accent bg-dg-bg font-semibold text-dg-accent' : 'border-transparent text-dg-header-text hover:bg-dg-bg hover:text-dg-text'
            }`}
          >
            <Icon aria-hidden />
            <span className="[writing-mode:vertical-rl]">{labels[id]}</span>
          </button>
        );
      })}
    </div>
  ) : null;

  const panel = open ? (
    <div
      // Without the strip there is no tab to belong to: the panel is named by its title instead.
      role={buttons ? 'tabpanel' : undefined}
      id={panelId}
      aria-labelledby={buttons ? tabId(tab) : `${uid}-title`}
      className={`relative z-10 flex w-80 min-w-0 flex-col border-dg-border bg-dg-bg shadow-dg-menu ${start ? 'border-e' : 'border-s'}`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-dg-border bg-dg-header px-3 py-2">
        <span id={`${uid}-title`} data-dg-sidebar-title="" className="truncate text-sm font-semibold text-dg-header-text">
          {labels[tab]}
        </span>
        <button
          type="button"
          aria-label={t.close}
          title={t.close}
          onClick={() => {
            // The close button goes away with the panel; hand focus to the panel's button (or, without the strip, the
            // control that opened it) rather than <body>.
            (buttons ? document.getElementById(tabId(tab)) : returnFocus())?.focus();
            grid.actions.toggleSidebar(false);
          }}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-dg text-dg-header-text hover:bg-dg-bg hover:text-dg-text"
        >
          <IconClose aria-hidden />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {tab === 'columns' ? (
          <div className="flex flex-col gap-2 p-2">
            {grid.groupingEnabled && uiProps.showGroupPanel ? <RowGroupsSection /> : null}
            <div className="flex gap-1">
              <input
                type="search"
                className={inputClass}
                placeholder={t.searchColumns}
                aria-label={t.searchColumns}
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  debounced(e.target.value);
                }}
              />
              <button type="button" className="shrink-0 rounded-dg px-2 text-xs text-dg-accent hover:bg-dg-hover" onClick={() => grid.actions.resetColumns()}>
                {t.resetColumns}
              </button>
            </div>
            <SidebarTree search={search} />
          </div>
        ) : tab === 'filters' ? (
          <FiltersPanel />
        ) : (
          <ViewsPanel />
        )}
      </div>
    </div>
  ) : null;

  return (
    // A landmark only while a panel is open: many grids on one page would otherwise each add a "Columns" landmark.
    <div
      role={open ? 'complementary' : undefined}
      aria-label={open ? t.columns : undefined}
      data-dg-sidebar=""
      className={`relative flex shrink-0 bg-dg-bg ${classNames.sidebar ?? ''}`}
    >
      {start ? strip : null}
      {panel}
      {start ? null : strip}
    </div>
  );
}

'use client';
import { EDITING_KEYS, NAVIGATION, resolveHotkeys, type NavigationKey } from '@gridwise/core';
import type { RefObject } from 'react';
import { useHotkeys, type UseHotkeyDefinition } from '@tanstack/react-hotkeys';
import type { RowData } from '@tanstack/react-table';
import type { GridHotkeyAction, HotkeysOptions } from '../../types';

export interface GridHotkeyHandlers {
  navigate: (key: NavigationKey, extend: boolean) => void;
  actions: Partial<Record<GridHotkeyAction, () => void>>;
  /** Whether a column is editable. Without one, the editing keys (F2, Backspace, Escape) aren't handled. */
  editable?: boolean;
}

/**
 * Registers the grid's keyboard shortcuts on the grid element only, so they
 * never fire elsewhere on the page. Typing in inputs (search, filters) is ignored.
 */
export function useGridHotkeys<TData extends RowData>(
  target: RefObject<HTMLElement | null>,
  bodyTarget: RefObject<HTMLElement | null>,
  options: HotkeysOptions | undefined,
  handlers: GridHotkeyHandlers,
  _rowType?: TData,
): void {
  const enabled = options?.enabled !== false;
  const bindings = resolveHotkeys(options);
  const definitions: UseHotkeyDefinition[] = [];
  // Keys from inside one of this grid's detail panels belong to the panel (a form, a nested grid). Hotkeys share one
  // listener, so the grid checks this itself, and leaves such keys' default action alone.
  const run = (fn: () => void) => (event: KeyboardEvent) => {
    const panel = (event.target as Element | null)?.closest?.('[data-dg-detail]');
    if (panel && bodyTarget.current?.contains(panel)) return;
    // A row's drag grip handles its own keys (Space lifts the row).
    if ((event.target as Element | null)?.closest?.('[data-dg-drag-handle]')) return;
    event.preventDefault();
    fn();
  };

  for (const [hotkey, key, extend] of NAVIGATION) {
    if (!handlers.editable && EDITING_KEYS.has(key)) continue;
    definitions.push({
      hotkey: hotkey as UseHotkeyDefinition['hotkey'],
      callback: run(() => handlers.navigate(key, extend)),
      options: { target: bodyTarget, enabled, ignoreInputs: true, preventDefault: false, meta: { name: `navigate:${key}` } },
    } as UseHotkeyDefinition);
  }
  for (const action of Object.keys(bindings) as GridHotkeyAction[]) {
    const hotkey = bindings[action];
    const handler = handlers.actions[action];
    if (!hotkey || !handler) continue;
    const bodyOnly = action === 'toggleRowSelection' || action === 'copy' || action === 'selectAll' || action === 'paste' || action === 'clearCells' || action === 'fillDown';
    definitions.push({
      hotkey: hotkey as UseHotkeyDefinition['hotkey'],
      callback: run(handler),
      options: {
        target: bodyOnly ? bodyTarget : target,
        enabled,
        ignoreInputs: true,
        preventDefault: false,
        conflictBehavior: 'allow',
        meta: { name: action },
      },
    } as UseHotkeyDefinition);
  }

  useHotkeys(definitions);
}

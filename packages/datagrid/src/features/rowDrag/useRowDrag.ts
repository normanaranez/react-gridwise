'use client';
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type RefObject } from 'react';
import type { RowData } from '@tanstack/react-table';
import type { Virtualizer } from '@tanstack/react-virtual';
import { isOwnElement } from '../../components/ownElement';
import type { GridRow, RowDropEvent } from '../../types';
import {
  blockedIds,
  isNoop,
  keyboardSlots,
  pointerPosition,
  type DropTarget,
  type GridLocale,
  type SlotRow,
} from '@gridwise/core';

export interface RowDragState {
  rowId: string;
  target: DropTarget | null;
  mode: 'pointer' | 'keyboard';
  /** Pointer position (pointer drags), for the preview. */
  x?: number;
  y?: number;
}

export interface RowDragUi<TData extends RowData = RowData> {
  /** Grips are shown but do nothing (sorted or grouped). */
  disabled: boolean;
  state: RowDragState | null;
  /** What the drag preview says: the row, or the row and where it will land. */
  previewText: string | null;
  canDrag: (row: GridRow<TData>) => boolean;
  onHandleMouseDown: (row: GridRow<TData>, e: ReactMouseEvent) => void;
  onHandleKeyDown: (row: GridRow<TData>, e: ReactKeyboardEvent) => void;
}

export interface UseRowDragArgs<TData extends RowData> {
  enabled: boolean;
  disabled: boolean;
  tree: boolean;
  rows: GridRow<TData>[];
  isDroppable: (row: GridRow<TData>) => boolean;
  scrollRef: RefObject<HTMLDivElement | null>;
  rowVirtualizer: Virtualizer<HTMLDivElement, HTMLDivElement>;
  onRowDrop: ((event: RowDropEvent<TData>) => void) | undefined;
  canDropRow: ((event: RowDropEvent<TData>) => boolean) | undefined;
  announce: (text: string) => void;
  labelOf: (row: GridRow<TData>) => string;
  locale: GridLocale;
  /** After a keyboard drop or cancel: put focus back on the row's grip (or its cell, if the grip is gone). */
  refocus: (rowId: string) => void;
}

const DRAG_THRESHOLD = 4;
const EDGE = 40;
const NO_DRAG: RowDragUi = { disabled: true, state: null, previewText: null, canDrag: () => false, onHandleMouseDown: () => {}, onHandleKeyDown: () => {} };

export function useRowDrag<TData extends RowData>(args: UseRowDragArgs<TData>): RowDragUi<TData> {
  const [state, setState] = useState<RowDragState | null>(null);
  const latest = useRef(args);
  latest.current = args;
  const stateRef = useRef(state);
  stateRef.current = state;
  const keyboard = useRef<{ slots: DropTarget[]; index: number; start: number } | null>(null);

  const slotRows = (): SlotRow[] =>
    latest.current.rows.map((r) => ({
      id: r.id,
      depth: r.depth,
      expandedWithChildren: r.getIsExpanded() && r.subRows.length > 0,
      droppable: latest.current.isDroppable(r),
    }));
  // Rows by id, rebuilt when the rows change: lookups run for every drop position, so they must be O(1).
  const byId = useRef<{ rows: GridRow<TData>[]; map: Map<string, GridRow<TData>> } | null>(null);
  const rowById = (id: string) => {
    const rows = latest.current.rows;
    if (byId.current?.rows !== rows) byId.current = { rows, map: new Map(rows.map((r) => [r.id, r])) };
    return byId.current.map.get(id);
  };
  const eventFor = (rowId: string, target: DropTarget): RowDropEvent<TData> | null => {
    const row = rowById(rowId);
    const targetRow = rowById(target.rowId);
    if (!row || !targetRow) return null;
    return { row: row.original, rowId, targetRow: targetRow.original, targetRowId: target.rowId, position: target.position };
  };
  const allowed = (rowId: string) => (target: DropTarget) => {
    if (target.position === 'inside' && !latest.current.tree) return false;
    const event = eventFor(rowId, target);
    return !!event && (latest.current.canDropRow?.(event) ?? true);
  };
  const say = (rowId: string, text: (label: string) => string) => {
    const row = rowById(rowId);
    if (row) latest.current.announce(text(latest.current.labelOf(row)));
  };
  const drop = (s: RowDragState) => {
    setState(null);
    keyboard.current = null;
    if (!s.target) return false;
    const event = eventFor(s.rowId, s.target);
    if (!event) return false;
    const target = rowById(s.target.rowId);
    latest.current.onRowDrop?.(event);
    say(s.rowId, (label) => latest.current.locale.rowDrop(label, event.position, target ? latest.current.labelOf(target) : ''));
    return true;
  };
  const cancel = (s: RowDragState) => {
    setState(null);
    keyboard.current = null;
    say(s.rowId, latest.current.locale.rowDragCancel);
  };

  /* ------------------------------ keyboard ------------------------------ */

  const moveKeyboard = (s: RowDragState, step: 1 | -1) => {
    const k = keyboard.current;
    if (!k || !k.slots.length) return;
    // From "where it is": down goes to `start`, up to `start - 1`.
    const next = k.index < 0 ? (step === 1 ? k.start : k.start - 1) : k.index + step;
    const index = Math.max(0, Math.min(k.slots.length - 1, next));
    k.index = index;
    const target = k.slots[index] as DropTarget;
    setState({ ...s, target });
    const targetRow = rowById(target.rowId);
    const rowIndex = latest.current.rows.findIndex((r) => r.id === target.rowId);
    if (rowIndex >= 0) latest.current.rowVirtualizer.scrollToIndex(rowIndex, { align: 'auto' });
    say(s.rowId, (label) => latest.current.locale.rowDragOver(label, target.position, targetRow ? latest.current.labelOf(targetRow) : ''));
  };

  // While a row is lifted, its keys belong to the drag: capture them before the grid's navigation and shortcuts,
  // wherever focus is (the grip may scroll out of view and unmount).
  useEffect(() => {
    if (!state) return;
    const onKey = (e: KeyboardEvent) => {
      const s = stateRef.current;
      if (!s) return;
      // Keys typed outside the grid (focus moved away) are not the drag's.
      const scroll = latest.current.scrollRef.current;
      const target = e.target as Node | null;
      if (target && target !== document.body && scroll && !scroll.contains(target)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        // A pointer drag ends here too: the mouse up that follows drops nothing.
        pointer.current = null;
        cancel(s);
        if (s.mode === 'keyboard') latest.current.refocus(s.rowId);
        return;
      }
      if (s.mode !== 'keyboard') return;
      if (e.key === 'Tab') {
        cancel(s);
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        moveKeyboard(s, e.key === 'ArrowDown' ? 1 : -1);
        return;
      }
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (!drop(s)) say(s.rowId, latest.current.locale.rowDragCancel);
        latest.current.refocus(s.rowId);
        return;
      }
      // Everything else waits until the row is dropped.
      if (!e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    // A keyboard drag ends when the user clicks anywhere or focus leaves the grid.
    const onPointerDown = () => {
      const s = stateRef.current;
      if (s?.mode === 'keyboard') cancel(s);
    };
    const onFocusIn = (e: FocusEvent) => {
      const s = stateRef.current;
      const scroll = latest.current.scrollRef.current;
      if (s?.mode === 'keyboard' && scroll && !scroll.contains(e.target as Node)) cancel(s);
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('focusin', onFocusIn, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('focusin', onFocusIn, true);
    };
  }, [state !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ------------------------------- pointer ------------------------------ */

  const pointer = useRef<{ rowId: string; x: number; y: number; started: boolean; lastX: number; lastY: number } | null>(null);

  const targetAt = (rowId: string, x: number, y: number): DropTarget | null => {
    const el = document.elementFromPoint?.(x, y)?.closest<HTMLElement>('[data-row-id]');
    const scroll = latest.current.scrollRef.current;
    if (!el || !scroll || !isOwnElement(scroll, el)) return null;
    const id = el.getAttribute('data-row-id') as string;
    const rows = slotRows();
    const dragIndex = rows.findIndex((r) => r.id === rowId);
    const row = rows.find((r) => r.id === id);
    if (!row || !row.droppable || dragIndex < 0 || blockedIds(rows, dragIndex).has(id)) return null;
    const rect = el.getBoundingClientRect();
    const fraction = rect.height ? (y - rect.top) / rect.height : 0.5;
    const target: DropTarget = { rowId: id, position: pointerPosition(fraction, latest.current.tree, row.expandedWithChildren) };
    if (isNoop(rows, dragIndex, target) || !allowed(rowId)(target)) return null;
    return target;
  };

  useEffect(() => {
    if (!state || state.mode !== 'pointer') return;
    let frame = 0;
    // Near the top or bottom edge, scroll, and re-read the row under the still pointer.
    const tick = () => {
      const p = pointer.current;
      const scroll = latest.current.scrollRef.current;
      if (p && scroll) {
        const rect = scroll.getBoundingClientRect();
        const speed = p.lastY < rect.top + EDGE ? -12 : p.lastY > rect.bottom - EDGE ? 12 : 0;
        if (speed && rect.height) {
          scroll.scrollTop += speed;
          const s = stateRef.current;
          if (s) setState({ ...s, target: targetAt(s.rowId, p.lastX, p.lastY) });
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state?.mode, state !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const onHandleMouseDown = (row: GridRow<TData>, e: ReactMouseEvent) => {
    e.stopPropagation();
    if (e.button !== 0 || args.disabled) return;
    e.preventDefault();
    pointer.current = { rowId: row.id, x: e.clientX, y: e.clientY, started: false, lastX: e.clientX, lastY: e.clientY };
    const onMove = (ev: MouseEvent) => {
      const p = pointer.current;
      if (!p) return;
      p.lastX = ev.clientX;
      p.lastY = ev.clientY;
      if (!p.started) {
        if (Math.abs(ev.clientX - p.x) < DRAG_THRESHOLD && Math.abs(ev.clientY - p.y) < DRAG_THRESHOLD) return;
        p.started = true;
      }
      setState({ rowId: p.rowId, mode: 'pointer', target: targetAt(p.rowId, ev.clientX, ev.clientY), x: ev.clientX, y: ev.clientY });
    };
    const onUp = (ev: MouseEvent) => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      const p = pointer.current;
      pointer.current = null;
      if (!p?.started) return;
      const s = stateRef.current;
      if (!s || s.mode !== 'pointer') return;
      drop({ ...s, target: targetAt(p.rowId, ev.clientX, ev.clientY) ?? s.target });
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const onHandleKeyDown = (row: GridRow<TData>, e: ReactKeyboardEvent) => {
    if (stateRef.current || (e.key !== ' ' && e.key !== 'Enter')) return;
    e.preventDefault();
    if (args.disabled) return;
    const rows = slotRows();
    const dragIndex = rows.findIndex((r) => r.id === row.id);
    if (dragIndex < 0) return;
    const { slots, start } = keyboardSlots(rows, dragIndex, args.tree, allowed(row.id));
    keyboard.current = { slots, index: -1, start };
    setState({ rowId: row.id, mode: 'keyboard', target: null });
    say(row.id, args.locale.rowDragStart);
  };

  // A grabbing hand everywhere while a row is held, not only over the grip.
  const pointerDrag = state?.mode === 'pointer';
  useEffect(() => {
    if (!pointerDrag) return;
    const previous = document.body.style.cursor;
    document.body.style.cursor = 'grabbing';
    return () => {
      document.body.style.cursor = previous;
    };
  }, [pointerDrag]);

  // `rowDrag` turned off ends a drag in progress, with no drop: the window key handler would keep swallowing keys.
  useEffect(() => {
    if (args.enabled) return;
    pointer.current = null;
    keyboard.current = null;
    setState(null);
  }, [args.enabled]);

  if (!args.enabled) return NO_DRAG as RowDragUi<TData>;
  const dragged = state ? rowById(state.rowId) : undefined;
  const targetRow = state?.target ? rowById(state.target.rowId) : undefined;
  const previewText = dragged
    ? state?.target && targetRow
      ? args.locale.rowDragOver(args.labelOf(dragged), state.target.position, args.labelOf(targetRow))
      : args.labelOf(dragged)
    : null;
  return {
    disabled: args.disabled,
    state,
    previewText,
    canDrag: (row) => args.isDroppable(row),
    onHandleMouseDown,
    onHandleKeyDown,
  };
}

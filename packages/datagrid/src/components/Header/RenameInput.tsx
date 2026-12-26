'use client';
import { useEffect, useRef, type KeyboardEvent, type SyntheticEvent } from 'react';
import { useGridUi } from '../GridContext';

const stop = (e: SyntheticEvent) => e.stopPropagation();

/** Text box in place of a header's title. Enter or leaving it saves, Escape cancels, an empty name restores the original. */
export function RenameInput({ id, onClose }: { id: string; onClose: () => void }) {
  const { grid } = useGridUi();
  const label = grid.getLabel(id);
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);

  // In an effect, not `autoFocus`: a closing menu gives focus back to its button first, which would blur the text box.
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  const finish = (save: boolean, refocus: boolean) => {
    if (done.current) return;
    done.current = true;
    const input = ref.current;
    if (save && input) grid.actions.renameColumn(id, input.value);
    if (refocus) input?.closest<HTMLElement>('[role="columnheader"]')?.focus();
    onClose();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation();
    // Enter that picks an IME suggestion belongs to the text.
    if (e.nativeEvent.isComposing) return;
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    e.preventDefault();
    finish(e.key === 'Enter', true);
  };

  return (
    <input
      ref={ref}
      type="text"
      defaultValue={label}
      aria-label={grid.locale.columnName(label)}
      // The header sorts on click, drags on press and has its own context menu.
      onClick={stop}
      onPointerDown={stop}
      onContextMenu={stop}
      onKeyDown={onKeyDown}
      onBlur={() => finish(true, false)}
      className="w-full min-w-0 cursor-text rounded border border-dg-accent bg-dg-bg px-1 py-0.5 text-dg-text outline-none select-text"
      style={{ font: 'inherit' }}
    />
  );
}

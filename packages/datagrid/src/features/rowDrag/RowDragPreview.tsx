'use client';
import { createPortal } from 'react-dom';
import { useGridUi } from '../../components/GridContext';
import { IconGrip } from '../../components/Icons';

/** Offset from the pointer, so the preview never sits under it (and never hides the row being pointed at). */
const OFFSET = 12;

/**
 * Follows the pointer during a pointer drag: which row is held, and where it will land. Screen readers get the same
 * through announcements, so it's hidden from them.
 */
export function RowDragPreview() {
  const { rowDrag, portal } = useGridUi();
  const s = rowDrag.state;
  if (!s || s.mode !== 'pointer' || s.x === undefined || s.y === undefined || !rowDrag.previewText || !portal) return null;
  return createPortal(
    <div
      aria-hidden="true"
      data-dg-drag-preview=""
      data-drop={s.target?.position}
      className={`dg-drag-preview pointer-events-none fixed z-50 flex max-w-72 items-center gap-2 rounded-md border border-dg-border bg-dg-menu px-2.5 py-1.5 text-sm text-dg-text shadow-lg`}
      // Pointer coordinates are from the viewport's left edge, also in RTL.
      style={{ left: 0, top: 0, transform: `translate(${s.x + OFFSET}px, ${s.y + OFFSET}px)` }}
    >
      <IconGrip aria-hidden className="size-3.5 shrink-0 text-dg-muted" />
      <span className="truncate">{rowDrag.previewText}</span>
    </div>,
    portal,
  );
}

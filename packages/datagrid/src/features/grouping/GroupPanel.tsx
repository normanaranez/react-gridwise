'use client';
import { useDroppable } from '@dnd-kit/core';
import { useGridUi } from '../../components/GridContext';
import { IconClose, IconGroup } from '../../components/Icons';

export const GROUP_PANEL_ID = '__group_panel__';

/** Class strings and icon sizes for each `groupPanelSize`; `small` is the original look. */
const SIZES = {
  small: { text: 'text-xs', chip: 'gap-1 px-2 py-0.5', button: 'px-1.5 py-0.5', icon: 12, lead: 14 },
  medium: { text: 'text-sm', chip: 'gap-1.5 px-2.5 py-1', button: 'px-2 py-1', icon: 14, lead: 16 },
  large: { text: 'text-base', chip: 'gap-1.5 px-3 py-1.5', button: 'px-2.5 py-1.5', icon: 16, lead: 18 },
} as const;

/** "Group by" drop zone: drag a header here, or use the header menu. */
export function GroupPanel() {
  const { grid, props } = useGridUi();
  const t = grid.locale;
  const grouping = grid.config.grouping ?? [];
  const size = props.groupPanelSize ?? 'small';
  const s = SIZES[size];
  const { setNodeRef, isOver } = useDroppable({ id: GROUP_PANEL_ID, data: { target: 'group-panel' } });
  return (
    <div
      ref={setNodeRef}
      role="region"
      aria-label={t.groupBy}
      data-dg-size={size}
      style={{ minHeight: `${props.groupPanelHeight ?? 40}px` }}
      className={`flex flex-wrap items-center gap-1.5 border-b border-dg-border px-2 py-1.5 ${s.text} ${isOver ? 'bg-dg-range' : ''}`}
    >
      <IconGroup aria-hidden width={s.lead} height={s.lead} className="shrink-0 text-dg-muted" />
      {grouping.length === 0 ? <span className="text-dg-muted">{t.groupPanelPlaceholder}</span> : null}
      {grouping.map((id, i) => (
        <span key={id} className={`inline-flex items-center rounded-full border border-dg-border bg-dg-header ${s.chip}`}>
          {i > 0 ? <span aria-hidden className="text-dg-muted">›</span> : null}
          {grid.getLabel(id)}
          <button
            type="button"
            aria-label={`${t.ungroup} ${grid.getLabel(id)}`}
            className="rounded-full hover:text-dg-danger"
            onClick={() => grid.actions.setGrouping(grouping.filter((g) => g !== id))}
          >
            <IconClose width={s.icon} height={s.icon} />
          </button>
        </span>
      ))}
      {grouping.length ? (
        <span className="ms-auto flex gap-1">
          <button type="button" className={`rounded-dg hover:bg-dg-hover ${s.button}`} onClick={() => grid.table.toggleAllRowsExpanded(true)}>
            {t.expandAll}
          </button>
          <button type="button" className={`rounded-dg hover:bg-dg-hover ${s.button}`} onClick={() => grid.table.toggleAllRowsExpanded(false)}>
            {t.collapseAll}
          </button>
        </span>
      ) : null}
    </div>
  );
}

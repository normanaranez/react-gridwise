'use client';
import { useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
  type Active,
  type Announcements,
  type ClientRect,
  type CollisionDetection,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useGridUi } from '../../components/GridContext';
import { IconClose, IconGroup } from '../../components/Icons';

export const GROUP_PANEL_ID = '__group_panel__';

/** Class strings and icon sizes for each `groupPanelSize`; `small` is the original look. */
const SIZES = {
  small: { text: 'text-xs', chip: 'gap-1 px-2 py-0.5', button: 'px-1.5 py-0.5', icon: 12, lead: 14 },
  medium: { text: 'text-sm', chip: 'gap-1.5 px-2.5 py-1', button: 'px-2 py-1', icon: 14, lead: 16 },
  large: { text: 'text-base', chip: 'gap-1.5 px-3 py-1.5', button: 'px-2.5 py-1.5', icon: 16, lead: 18 },
} as const;
type SizeClasses = (typeof SIZES)[keyof typeof SIZES];

/** `dg-group-chip` (styles.css) tints a chip with the theme's text colour, so it stands out in every theme. */
const CHIP = 'dg-group-chip inline-flex items-center rounded-full border';

function centreInside(rect: ClientRect | null | undefined, box: DOMRect | undefined) {
  if (!rect || !box) return true;
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
}

function GroupChip({ id, index, s, onRemove }: { id: string; index: number; s: SizeClasses; onRemove: () => void }) {
  const { grid } = useGridUi();
  const t = grid.locale;
  const label = grid.getLabel(id);
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id,
    attributes: { roleDescription: t.groupChipRoleDescription },
  });
  return (
    <span
      ref={setNodeRef}
      data-dg-group-chip={id}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`${CHIP} ${s.chip} ${isDragging ? 'opacity-40' : ''}`}
    >
      {index > 0 ? <span aria-hidden className="text-dg-muted">›</span> : null}
      <span ref={setActivatorNodeRef} {...attributes} {...listeners} className="cursor-grab touch-none rounded-dg">
        {label}
      </span>
      <button type="button" aria-label={`${t.ungroup} ${label}`} className="rounded-full hover:text-dg-danger" onClick={onRemove}>
        <IconClose width={s.icon} height={s.icon} />
      </button>
    </span>
  );
}

/**
 * "Group by" drop zone: drag a header here (it lands where it's dropped among the chips), or use the header menu.
 * Chips are sortable in their own drag context, by pointer or keyboard; one let go outside the panel is ungrouped.
 */
export function GroupPanel() {
  const { grid, props, portal } = useGridUi();
  const t = grid.locale;
  const grouping = grid.config.grouping ?? [];
  const size = props.groupPanelSize ?? 'small';
  const s = SIZES[size];
  const { setNodeRef, isOver } = useDroppable({ id: GROUP_PANEL_ID, data: { target: 'group-panel' } });
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [outside, setOutside] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  );

  const isOutside = (active: Active) => !centreInside(active.rect.current.translated, panelRef.current?.getBoundingClientRect());
  // Outside the panel nothing is under the chip, so the others fall back into place and letting go removes it.
  const collision: CollisionDetection = (args) =>
    centreInside(args.collisionRect, panelRef.current?.getBoundingClientRect()) ? closestCenter(args) : [];
  const remove = (id: string) => grid.actions.setGrouping(grouping.filter((g) => g !== id));
  const label = (id: unknown) => grid.getLabel(String(id));
  const position = (id: unknown) => grouping.indexOf(String(id)) + 1;

  const announcements: Announcements = {
    onDragStart: ({ active }) => t.groupChipPickedUp(label(active.id)),
    onDragMove: ({ active }) => (isOutside(active) ? t.groupChipOutside(label(active.id)) : undefined),
    onDragOver: ({ active, over }) => (over ? t.groupChipMoved(label(active.id), position(over.id), grouping.length) : undefined),
    onDragEnd: ({ active, over }) =>
      isOutside(active)
        ? t.groupChipRemoved(label(active.id))
        : over
          ? t.groupChipDropped(label(active.id), position(over.id), grouping.length)
          : t.groupChipCancelled(label(active.id)),
    onDragCancel: ({ active }) => t.groupChipCancelled(label(active.id)),
  };

  const onDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    setOutside(false);
    const id = String(e.active.id);
    if (isOutside(e.active)) return remove(id);
    if (!e.over || e.over.id === e.active.id) return;
    grid.actions.setGrouping(arrayMove(grouping, grouping.indexOf(id), grouping.indexOf(String(e.over.id))));
  };

  return (
    <div
      ref={(el) => {
        setNodeRef(el);
        panelRef.current = el;
      }}
      role="region"
      aria-label={t.groupBy}
      data-dg-group-panel=""
      data-dg-size={size}
      style={{ minHeight: `${props.groupPanelHeight ?? 40}px` }}
      className={`flex flex-wrap items-center gap-1.5 border-b border-dg-border px-2 py-1.5 ${s.text} ${isOver ? 'bg-dg-range' : ''}`}
    >
      <IconGroup aria-hidden width={s.lead} height={s.lead} className="shrink-0 text-dg-muted" />
      {grouping.length === 0 ? <span className="text-dg-muted">{t.groupPanelPlaceholder}</span> : null}
      <DndContext
        sensors={sensors}
        collisionDetection={collision}
        onDragStart={(e) => setActiveId(String(e.active.id))}
        onDragMove={(e) => setOutside(isOutside(e.active))}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setActiveId(null);
          setOutside(false);
        }}
        accessibility={{
          announcements,
          screenReaderInstructions: { draggable: t.groupChipInstructions },
          ...(portal ? { container: portal } : {}),
        }}
      >
        <SortableContext items={grouping} strategy={rectSortingStrategy}>
          {grouping.map((id, i) => (
            <GroupChip key={id} id={id} index={i} s={s} onRemove={() => remove(id)} />
          ))}
        </SortableContext>
        <DragOverlay dropAnimation={null}>
          {activeId ? (
            <span
              data-dg-group-chip-preview=""
              className={`inline-flex items-center rounded-full border bg-dg-menu shadow-dg-menu ${s.chip} ${s.text} ${outside ? 'border-dg-danger text-dg-danger' : 'border-dg-border text-dg-text'}`}
            >
              {outside ? <IconClose aria-hidden width={s.icon} height={s.icon} /> : null}
              {grid.getLabel(activeId)}
            </span>
          ) : null}
        </DragOverlay>
      </DndContext>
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

# Group panel: visible chips and AG Grid-style dragging (design)

Asked for by the user on 2026-12-15 ("do what is best, make sure a similar behavior as ag-grid regarding the group panel"). React first, then `@gridwise/vue`.

## Intent

The group panel's chips use `headerBg` on the grid background, nearly the same colour in most presets (`#f8fafc` on `#ffffff` in the default theme; both white in Element Plus), so users can't see them. And the order of groups can only be changed from the sidebar's Row groups section. AG Grid's row group panel lets users drag chips to reorder, drag a chip out to remove it, and drop a column between chips.

## Goals

1. **Visible chips:** a chip is tinted with the theme's text colour (`bg-dg-text/[0.07]`, border `dg-text/20`, hover `/[0.12]`): darker than the panel in light themes, lighter in dark ones, in every preset, with no new token.
2. **Reorder by dragging:** pointer drag, and keyboard (focus a chip's label, Space picks up, arrows move, Space or Enter drops, Escape cancels). The order is `config.grouping`, so it's undoable, saved with views and persisted like any grouping change.
3. **Drag out to remove:** releasing a dragged chip outside the panel removes that group. While it's outside, the drag preview shows it will be removed (danger border and a remove icon).
4. **Insert where dropped:** a header dropped onto the panel is inserted at the pointer's position among the chips (before the first chip whose centre is after the pointer, line by line), not always at the end.

## Non-goals

- No live preview of where a dragged *header* will land among chips (the panel's highlight stays the only cue).
- Keyboard users can't drag a chip out; the × button removes a group.
- Headers still can't be dragged onto the panel with the keyboard (unchanged).

## Constraints

- Chips get their own dnd-kit context (`DndContext` + `SortableContext`, `rectSortingStrategy`) inside the panel, separate from the header drag context, so header reordering rules are untouched. The panel's drop zone stays registered with the header context.
- The drag handle is the chip's label (`role="button"` from dnd-kit); the × button stays a sibling, so no interactive element is nested in another (axe `nested-interactive`).
- Every announcement and instruction is a locale string.

## Public API (locale keys, added to `GridLocale` and `en`)

```ts
groupChipRoleDescription: string;                                  // 'row group'
groupChipInstructions: string;                                     // 'To move a row group, press Space. Use the arrow keys to move it, then press Space or Enter to drop it, or Escape to cancel.'
groupChipPickedUp: (label: string) => string;                      // 'Picked up row group Department.'
groupChipMoved: (label: string, position: number, total: number) => string;   // 'Row group Department moved to position 2 of 3.'
groupChipOutside: (label: string) => string;                       // 'Release to remove row group Department.'
groupChipDropped: (label: string, position: number, total: number) => string; // 'Row group Department dropped at position 2 of 3.'
groupChipRemoved: (label: string) => string;                       // 'Removed row group Department.'
groupChipCancelled: (label: string) => string;                     // 'Moving row group Department was cancelled.'
```

No new props. Chips carry `data-dg-group-chip="<column id>"`.

## Approaches considered

- **A separate drag context for chips (chosen):** keyboard and pointer support from dnd-kit's sortable, isolated from header dragging.
- Chips inside the header drag context: one system, but the header collision rules (siblings only, panel wins) would have to learn about chips; risk to header reordering.
- Native HTML drag: smallest, but no keyboard and a different feel from header dragging.

## Left to the builder

Exact drag-preview styling; the insert-position helper's shape (a pure function over chip rects, unit-tested).

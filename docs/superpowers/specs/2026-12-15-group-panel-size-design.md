# Group panel size and height (design)

Approved by the user on 2026-12-15. React first, then ported to `@gridwise/vue`.

## Intent

With `showGroupPanel`, the chips for grouped columns are small (12px text, about 20px tall) and the panel's height is fixed by a CSS class. Users want to choose a chip size and set the panel's height, as AG Grid users can, and want the panel to explain itself at a glance.

## Goals

- `groupPanelSize?: 'small' | 'medium' | 'large'`, default `'small'` (today's look, so no grid changes unless it opts in).
- `groupPanelHeight?: number`, the panel's **minimum** height in pixels, default `40` (today's `min-h-10`). Chips stay vertically centred; the panel grows when they wrap, so nothing is clipped.
- A leading group icon (`IconGroup`, decorative) at the start of the panel, before the hint text and before the chips, like AG Grid's panel. The hint text stays "Drag a column header here to group by it" (`groupPanelPlaceholder`).

## Non-goals

- Not part of `GridConfig`: not persisted, not in views.
- No new theme tokens or CSS variables; no new locale keys.

## Public API

```ts
/** Size of the group panel's chips, text and buttons. @default 'small' */
groupPanelSize?: 'small' | 'medium' | 'large';
/** Minimum height of the group panel in pixels. Chips stay vertically centred; the panel grows if they wrap. @default 40 */
groupPanelHeight?: number;
```

```tsx
<DataGrid showGroupPanel groupPanelSize="large" groupPanelHeight={56} {...props} />
```

Both are styled-grid props, so they join `DataGridUiProps` (not options of `useDataGrid`). In Vue: `group-panel-size`, `group-panel-height`.

## Sizes (builder's call, approved as "small is today, medium and large step up")

| Size | Panel text | Chip padding | Close icon | Leading icon |
| --- | --- | --- | --- | --- |
| small | 12px (`text-xs`) | `px-2 py-0.5` | 12px | 14px |
| medium | 14px (`text-sm`) | `px-2.5 py-1` | 14px | 16px |
| large | 16px (`text-base`) | `px-3 py-1.5` | 16px | 18px |

The hint text and the Expand all / Collapse all buttons follow the panel text size. The panel carries `data-dg-size` so apps can target a size in CSS.

## Approaches considered

- **Two props (chosen):** what the user asked for; simple to document and type.
- One `groupPanel` options object, or widening `showGroupPanel` to `boolean | options`: groups the settings but changes an existing prop's type for two values.
- Theme tokens / CSS variables: themeable, but the user asked for props, and chip size isn't a colour or density concern.

# Sidebar panels (AG Grid style) — design

**Asked by the user, 2026-12-15:** "if you toggle the sidebar it shows the sidebar that has a tab for columns, filters, and views. can we make them separated just like in the ag-grid, also … it is not noticeable sidebar, make some enhancement on the sidebar wrapper." Port to `vue-gridwise` afterwards.

## Decisions (user, via questions)

- **Layout: AG Grid style.** A slim vertical strip of buttons (Columns, Filters, Views — whichever tabs are on) always sits on the grid's sidebar edge. Clicking a button opens just that panel; clicking the open one closes it; clicking another switches. <kbd>Mod+B</kbd>, the toolbar toggle and `ref.toggleSidebar()` open the last panel used (or `defaultTab`, else the first).
- **Wrapper:** the panel gets a header with its title and a ✕ close button (locale `close`) and a raised surface (header-tinted strip and header, `shadow-dg-menu` towards the grid, stronger edge). A slide-in/out animation was built, then removed at the user's request ("use the original animation"): the panel appears and disappears at once, as before.
- **Remembering:** session only. The stored config keeps `sidebarOpen` as today; which panel is open is component state. No `GridConfig` change.

## Public API

No new types, props, locale keys, CSS variables, `classNames` slots or hotkeys. Behaviour changes (breaking, so a **major**: React 4.0.0, Vue 2.0.0):

- Every grid with the sidebar enabled (the default) shows the button strip, even while closed.
- A single tab still gets its button (AG Grid does); the 3.0 rule "one tab hides the tab strip" is gone. With every tab off there is still no sidebar and no toggle.
- `sidebar.tabs`, the flags and `defaultTab` keep their meaning. `classNames.sidebar` styles the whole sidebar (strip and panel).

## Accessibility

The strip is `role="tablist"` with `aria-orientation="vertical"`; each button is a `role="tab"` (`aria-selected` while its panel is open, roving `tabIndex`, `aria-controls` while open). Arrow keys (Up/Down, and Left/Right as before) move between buttons and switch the panel while it is open. The open panel is `role="tabpanel"`, labelled by its button. The sidebar is a `complementary` landmark ("Columns") only while a panel is open, as before; the always-shown strip would otherwise add one landmark per grid, and pages with several grids fail axe's `landmark-unique`.

## Tests (React twins; Vue gets the same names)

Updated in `SidebarTabs.test.tsx`: the default shows only the Columns button and panel; a single non-Columns tab shows its button and panel. New: buttons show while closed (with no landmark); a button opens its panel and closes it again; another button switches; the header shows the title and ✕ closes; closing with ✕ moves focus to the panel's button; Mod+B reopens the last panel; arrow keys move between buttons without opening a closed panel.

Arrowing to a button while closed makes it the panel Mod+B opens (the last one *chosen*), and no tab reports `aria-selected="true"` while closed: the tabs stay named, focusable and unconnected (`aria-controls` only while open), which axe accepts.

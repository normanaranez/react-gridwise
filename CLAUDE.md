# CLAUDE.md

How to work in this repo. Read it at the start of every session. `CONTRIBUTING.md` is the human guide; this file adds the rules and lessons an agent needs. When they disagree, this file wins (and fix the other one).

## The project

`@gridwise/react`: an AG Grid-style React data grid built on TanStack Table v9, TanStack Virtual, dnd-kit and Tailwind v4. pnpm monorepo.

| Path | What |
| --- | --- |
| `packages/datagrid/` | The published library |
| `packages/datagrid/src/types.ts` | Public props and types. **Any change here is a public API change** |
| `packages/datagrid/src/core/useDataGrid.ts` | All grid logic without markup (also the headless entry) |
| `packages/datagrid/src/DataGrid.tsx` | The styled component: layout, keyboard navigation, export, ref API |
| `packages/datagrid/src/features/<area>/` | One folder per feature (grouping, tree, selection, filter, export, …) |
| `../core-gridwise/packages/core/src/features/i18n/locales/en.ts` | Every UI string (`GridLocale` interface + `en` values), re-exported here |
| `packages/datagrid/tests/{unit,components,ssr}` | Vitest + Testing Library (jsdom) |
| `apps/docs/` | Docs site (Vite + React Router + MDX), deployed to https://normanaranez.github.io/react-gridwise/ |
| `apps/docs/src/examples/*.tsx` | Live examples, used in MDX as `<Example name="File" />`; `mockApi.ts` is the fake backend |
| `e2e/` | Playwright specs (+ axe scans and visual snapshots) |
| `docs/superpowers/{specs,plans}/` | Design specs and implementation plans, one pair per feature |
| `../core-gridwise` | `@gridwise/core`: the framework-free logic the React, Vue, Svelte and Angular grids share (filters, editing, export, clipboard, saved config, themes, English locale) |

Naming: the product is **GridWise** (docs header, page titles, prose); the npm package is `@gridwise/react`; the React component stays `<DataGrid>` (public API).

Default branch: `master` (not `main`). Releases come from Changesets via `.github/workflows/release.yml`.

## Branches and releases

- **Branch from `master` and open the PR into `master`.** There is no `develop` step (user, 2026-12-27).
- **Before a PR is merged, everything has been tested:** every check in the definition of done and the browser tests ran on the final code, and CI is green. A failure is fixed or explained to the user first, never waved through.

## Rules (always)

1. **Ask before changing the public API.** That is anything exported from the package: `types.ts`, `DataGridRef` methods, column `meta`, `GridConfig` (a stored-shape change bumps `SCHEMA.version` in `features/persistence/config.ts` of `@gridwise/core` and adds a `SCHEMA.migrations` entry; `CONFIG_VERSION`/`configVersion` belong to the app), locale keys, CSS variables, `classNames` slots and default hotkeys. Show the TypeScript signature and a usage example, and wait for a yes. Widening a type so valid code compiles (for example `BivariantFn`) is still worth a mention.
2. **After each step, run the app and the tests before moving on.** "Tests pass" means the commands below were run in this session and their output was read.
3. **Never add Claude attribution** (`Co-Authored-By: Claude`, "Generated with Claude Code") to commits or PRs.
4. **Never commit, push, merge, tag or publish without being asked.** Work on a feature branch (`feat/<name>`), never directly on `master`.
5. **Never paste, store or use secrets** (npm tokens and the like). If one shows up in chat, tell the user to revoke it.
6. **Write tests first.** Write the test, watch it fail for the right reason, then implement. Every bug fix ships with a test that fails without the fix.
7. **Record what you learn.** When something surprising costs you time, add a dated line to [Lessons learned](#lessons-learned) in the same change (see [Self-learning](#self-learning)).
8. **Run the full test suites for any feature a change touches.** Not just the new or nearby tests: `pnpm test` and the whole `pnpm test:e2e:docker` run, and read the output, before calling a step done.
9. **Framework-free logic belongs in `@gridwise/core`, not here.** Pure functions, stores without reactivity, constants, locale strings and themes go there; components, hooks, drag and drop, and anything typed with TanStack Table stay. Change core first, test it here before its release with `node scripts/use-local-core.mjs ../react-gridwise` (run in `../core-gridwise`; `--restore` undoes it), release it, then raise the `@gridwise/core` range. Never commit that override, a `file:` or `link:` dependency, or core's source. `types.ts` keeps the public types, and core has its own copy of the framework-free ones: change both (`coreTypes.test.ts` fails when they differ).

## Commands

Run from the repo root unless noted.

| Command | When |
| --- | --- |
| `pnpm dev` | Docs site with the live library at http://localhost:5173. Use it to try a change by hand |
| `pnpm --filter @gridwise/react exec vitest run [file]` | Library tests (fast, ~4 s); pass a file while iterating |
| `pnpm --filter @gridwise/react test:watch` | Watch mode |
| `pnpm typecheck` | **Root**, not just the package: the docs tsconfig is stricter (unused locals) and also checks the library source |
| `pnpm lint` | oxlint. Two `only-export-components` warnings in `apps/docs/src/components` already exist; add no new ones |
| `pnpm test` | All workspace tests |
| `pnpm build` | Library, then docs (docs `build` regenerates `apps/docs/src/generated/api.json` from `types.ts`, so commit it) |
| `pnpm --filter @gridwise/react size` | Bundle budgets in `packages/datagrid/.size-limit.json` (all features 134 kB, headless 48 kB, styles 4.5 kB) |
| `pnpm test:e2e:docker` [spec…] | Playwright in the same Docker image CI uses. **Use this, not `pnpm test:e2e`**, or visual snapshots differ by font rendering |
| `pnpm changeset` | Add a changeset for any user-visible change |

The definition of done for a change: `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm --filter @gridwise/react size` all green, plus `pnpm test:e2e:docker` when UI, keyboard, focus, layout or ARIA changed.

## Testing standards

- **Test behaviour through the public surface.** Render `<DataGrid>`, act like a user, and assert on what's on screen (roles, names, text, ARIA attributes) and on callback arguments (`onSelectionChange`, `onConfigChange`). Pure modules (`serverGroups.ts`, `filterFns`, `export`) are unit-tested in `@gridwise/core`.
- **Name tests by behaviour**, for example `'blank values form one "(Blank)" group'`.
- **Where tests go:** `tests/components/<Feature>.test.tsx` for UI behaviour, `tests/unit/<module>.test.ts` for pure logic, `e2e/<feature>.spec.ts` for what jsdom can't do (drag and drop, scrolling and virtualization, real focus, layout), and add new pages with grids to the `pages` list in `e2e/a11y.spec.ts`.
- **Server data in tests:** fake `fetchPage`/`fetchGroups` with `vi.fn`. For ordering bugs, hold promises open and resolve them out of order.
- **jsdom gotchas** (all hit for real):
  - `fireEvent.click` does not focus a cell. Focus it like `tests/components/TreeData.test.tsx` does: `fireEvent.mouseDown(cell); fireEvent.mouseUp(cell);`, then send keys to the grid element (`screen.getByRole('grid' | 'treegrid')`).
  - Focus moves in `requestAnimationFrame`, so assert focus inside `waitFor`.
  - An active filter highlights matches, which splits cell text, so `getByText('Ada')` fails. Find the row by `textContent` instead.
  - A grid is `role="treegrid"` while grouped or with tree data and `role="grid"` otherwise. Locators in e2e must allow both when grouping changes.
- **Playwright:** a locator like `[aria-expanded="false"]` re-resolves after the state changes. Pin rows by `data-row-id` before acting on them.
- **Flaky means broken.** Re-run a new async test three times before calling it green.

## Code conventions

- TypeScript strict, React function components, `'use client'` at the top of files with hooks or components.
- Every UI string goes in the locale (`GridLocale` + `en`), never hard-coded. Accessible names use the locale too.
- New behaviour is opt-in, and disabled features render nothing extra. For example, all grouping UI appears only with `showGroupPanel`, and grouping is off with `treeData` or `renderDetail`.
- Built-in columns use ids starting with `__` (`SELECT_COLUMN_ID`, the expand column) or `dg-tree`. Skip them with `isSystemColumn`.
- Callbacks stored in column meta or props that users write with narrower types use `BivariantFn` (`types.ts`).
- Development-only warnings go through `core/warnOnce.ts` (`useWarnOnce`), or core's `warnOnce` outside a component.
- Comments explain *why*, not *what*. Keep JSDoc on everything in `types.ts`, because the docs props tables are generated from it.
- Docs: each user-facing change updates or adds an MDX page with a small runnable example in `apps/docs/src/examples/`. Internal links look like `[Tree Data](/features/tree-data)`.
- Commits: Conventional Commits, `type(scope): imperative lower-case summary` (`feat(grouping): …`, `fix(filter): …`, `docs: …`, `test(grouping): …`).
- Changesets: `minor` for features, `patch` for fixes (on `0.x`, breaking changes are `minor` and called out). Write them for users.

## How features get built

For anything bigger than a small fix:

1. **Design:** a spec in `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`, approved by the user, including the exact public API.
2. **Plan:** `docs/superpowers/plans/YYYY-MM-DD-<topic>.md`: tasks with files, interfaces, failing tests first, a commit per task, Global Constraints and a Review Focus list.
3. **Build** task by task with TDD. Progress and every judgment call (`Ruling: <what> — <why> — <cost if wrong>`) go in the git-ignored ledger `.superpowers/sdd/<plan>/progress.md`.
4. **Review** the whole branch with a fresh reviewer, fix the Critical/Important findings with a test each, then report the rulings and the deferred minor findings to the user.

## Architecture notes worth knowing

- **Data modes** in `useDataGrid`: client `data`; server `fetchPage` (infinite, `useInfiniteRows`); `dataSource` (React Query adapter); tree data (`useTreeModel`, fed to TanStack via `data` + `getSubRows`); server grouping (`useServerGroups`, also via `data` + `getSubRows`, with `manualGrouping`). Server nodes (`{ __dgServer: 'group' | 'more' }`) are detected with `isServerNode`.
- **A group row** is either TanStack's (`row.getIsGrouped()`) or a server node. Always test with `grid.isGroupRow(row)`, never `getIsGrouped()` alone.
- **Expansion state** is shared by grouping, tree data and master-detail. `autoResetExpanded` is off so new data never collapses what the user opened.
- **Selection** is kept by row id (`useRowSelection`). Group rows stand for their leaf rows (`getRowIdsAt`, `groupLeafIds`).
- **Keyboard** navigation lives in `DataGrid.tsx` (`navigate`); configurable shortcuts are in `features/hotkeys/useGridHotkeys.ts`.

## Self-learning

This file is the project's memory. Keep it true:

- **When to add a lesson:** a test failed for a reason you didn't expect, a tool behaved surprisingly, CI broke, or the user corrected you. Add one dated line under Lessons learned: the trap and what to do instead. Do it in the same change as the fix.
- **When the user states a preference or rule** ("always…", "never…", "from now on…"), add it to Rules.
- **Keep it short.** Merge duplicates, delete lessons that no longer apply (for example after a dependency upgrade), and keep each entry to one or two lines. Facts the code or git history already shows don't belong here.
- **Before starting work, skim Lessons learned** for anything that touches the area you're changing.

## Lessons learned

- 2026-12-30: An effect that copies grid state back into an input runs after the paint, so in a big grid it can overwrite letters typed in between (`GlobalSearch` and the filter row lost them at 100k rows; the filter row only for good when a third letter followed, so test three). Skip the copy when the state is what the input itself applied.
- 2026-12-30: After a dependency upgrade, Vitest can keep using the old version: its transform cache (`node_modules/.vitest-cache`) stores resolved paths, so `@gridwise/core` was loaded twice and tests on symbols, `SCHEMA` and warnings failed. Run `pnpm exec vitest --clearCache` in `packages/datagrid` after changing a version.
- 2026-12-10: TanStack keys groups by `` `${value}` ``, so `null` becomes the text `"null"`. Normalise in `getGroupingValue` (blanks → `''`), not in the label.
- 2026-12-10: TanStack's `autoResetExpanded` collapses every row when `data` changes, which closed server groups as soon as their rows loaded. It's now `false` grid-wide.
- 2026-12-10: Server group nodes aren't `getIsGrouped()`. Keyboard handling silently ignored them until it switched to `grid.isGroupRow`.
- 2026-12-10: Export used only visible rows, so collapsed groups exported nothing. When grouped, export a collapsed group's leaf rows.
- 2026-12-10: Typing a prop as `FetchGroups` (`unknown` cursor) rejects a `FetchGroups<number>`. Function props users write with typed cursors need `BivariantFn` (`fetchGroups` and `fetchPage` both use it now).
- 2026-12-10: In Python edit scripts, `open(p,'w').write(open(p).read())` truncates the file before reading it, and wiped `useDataGrid.ts` once. Read first, then write.
- 2026-12-10: Server group path keys are `JSON.stringify(path)`, because joining with a separator made a blank key `''` collide with the top level. Row ids therefore contain quotes: build CSS selectors with `CSS.escape` in code and `JSON.stringify(id)` in Playwright.
- 2026-12-10: Server loading is render-driven: a group's placeholder row (`GroupStatusRow`) fetches when it mounts. Never fetch every opened node in an effect, or "Expand all" downloads the whole server.
- 2026-12-10: Per-row hot paths (checkbox `checkState` runs for every visible row on every render) must be O(1). Use id maps, not `rows.find`.
- 2026-12-10: Export and copy must use "data rows in display order" (`dataRowsInOrder` in `DataGrid.tsx`), never the rendered rows: collapsed groups hide selected rows.
- 2026-12-10: The headless bundle was at 34.56 / 35 kB before server grouping. Check `size` early when adding to `useDataGrid`.
- 2026-12-10: Renamed `@normanaranez/react-datagrid` to `@normanaranez/react-gridwise` (repo `normanaranez/react-gridwise`). The old npm package stops at 0.2.0. `package.json` `repository` must match the GitHub repo, or the provenance check fails when publishing. The docs base path comes from the repo name (`DOCS_BASE` in `docs.yml`).
- 2026-12-11: `pnpm test:e2e:docker` relinks `node_modules` to the container's store (`/work/...`), so a later host `pnpm add` fails with `ERR_PNPM_UNEXPECTED_STORE`. Run `pnpm install --frozen-lockfile` on the host first.
- 2026-12-11: Undo and redo test keys must press Ctrl *or* Meta, not both: TanStack hotkeys match modifiers exactly, so `{ ctrlKey: true, metaKey: true }` fires nothing.
- 2026-12-11: Tree data aggregates read leaf rows through their own reader, so wrapping a column's accessor (the edit overlay) didn't reach parent totals. A wrapper that changes values must hand the tree accessor a leaf reader (`SET_LEAF_READER`).
- 2026-12-11: `ref.expandAll()` opened only tree data until 0.6; it now opens row groups too.
- 2026-12-11: In jsdom, keys and paste fired on the grid have the grid as target; in a real browser the target can be an element inside the cell. Filter grid key/paste listeners by "not an editor or control", never by exact target, and keep an e2e for real paste.
- 2026-12-11: Column filter values are objects (`{ kind: 'text', op: 'equals', value }`); a bare string filters nothing.
- 2026-12-11: `vite preview` answers unknown paths with `index.html` and a 200, so an e2e check that a static file exists must also assert the content type isn't `text/html`.
- 2026-12-11: `@tanstack/react-hotkeys` registers with `afterDelegatedHandlers: true`, so grid shortcuts listen on the **document**. A React `stopPropagation` anywhere above a grid (a detail panel) silences that grid's shortcuts. Ignore keys by checking the target (`run` in `useGridHotkeys`, `isGridTarget`), never by stopping them.
- 2026-12-11: ARIA allows `aria-expanded` on a row only in a `treegrid`, and a row may only contain cells. Detail panels put `aria-expanded` on the expand button and sit in a spanning `gridcell`; axe catches both.
- 2026-12-11: Tests silence `console.log`. For a throwaway probe, write to `process.stderr`.
- 2026-12-11: `sanitizeConfig` stamps `schemaVersion`, so anything comparing configs (`configsEqual`, views' "modified") must ignore it, and a stored config (view, import, storage) must go through `upgradeSchema` *before* it is merged with the current one, or it inherits the current version and skips its migrations.
- 2026-12-11: `closest('[data-dg-detail]')` also finds an *outer* grid's panel around a nested grid. Bound such checks to this grid or row (`rowEl.contains(panel)`).
- 2026-12-11: With `expanded === true` ("Expand all") TanStack's `row.toggleExpanded()` treats every row as open, so it can't open a last-level server group. Toggle group rows with `toggleGroupRow` (`features/grouping/toggleGroup.ts`); server grouping overrides `getIsRowExpanded`.
- 2026-12-11: Undo must decide "row is gone" from the data source, not the row model: rows in closed groups or hidden by a tree filter aren't in the model but still exist (`getSourceRow`).
- 2026-12-11: Every way a config comes in (storage, views, import, `initialConfig`, `setConfig`) runs `upgradeSchema` first, so library migrations must be no-ops on configs already current (pinned in `config.test.ts`).
- 2026-12-11: A `null` cell never matches a number filter that has a value, whatever the op. Test filter behaviour with a row the filter should remove, not a blank one.
- 2026-12-11: TanStack's `row.toggleExpanded` ignores `getIsRowExpanded`. To change a row method, add a feature after `rowExpandingFeature` that wraps the prototype (`serverGroupExpandingFeature`); spread it in after `tableFeatures()`, which rejects unknown keys.
- 2026-12-11: Compare server cursors by value (`sameCursor`), never `Object.is`: servers rebuild object cursors on every response. A test of a would-be infinite request loop must cap its mock's calls and throw, or the worker dies out of memory instead of failing.
- 2026-12-14: Row virtualizer offsets start *below* the in-flow sticky top stack (header + pinned top rows), so `scrollToIndex` aligning to the end needs `scrollPaddingEnd` = top stack + bottom stack, measured (`useStickyStacks`), not row-height multiples (borders). Host Playwright lacks system libs here; only `pnpm test:e2e:docker` runs.
- 2026-12-14: The live region (`Announcer`) renders only when something announces (editable columns, `rowDrag`). A new feature that announces must make sure it's rendered, or its messages vanish silently.
- 2026-12-14: A control inside a cell that handles its own keys (the row-drag grip) must be skipped in `useGridHotkeys`' `run` by target (`[data-dg-drag-handle]`), or Space and the arrows also select rows and move focus.
- 2026-12-14: `page.mouse` works in viewport coordinates: for an example below the fold, `scrollIntoViewIfNeeded` the grid *and* the row before dragging, or the mouse lands on nothing and the test fails with no drag at all.
- 2026-12-14: Moved `@normanaranez/react-gridwise` to `@gridwise/react` (npm org `gridwise`) so `@gridwise/vue` and `@gridwise/svelte` can follow. The old package stops at 1.3.0 (deprecate it with `npm deprecate`). The GitHub repo and docs URL did not change: replace only the package name, never `normanaranez/react-gridwise` in URLs.
- 2026-12-14: Visual snapshots allow a 1% pixel diff, so a small new control (the toolbar's Views button) passes against stale baselines, and `--update-snapshots` rewrites only failing ones. After a UI change, re-record with `pnpm test:e2e:docker e2e/visual.spec.ts --update-snapshots=all` and look at the images.
- 2026-12-15: Anything a grid always renders must not be a named landmark: the docs home page has several grids, and identical "Columns" landmarks fail axe's `landmark-unique` (only Vue's whole-page `site.spec` scan caught it). The sidebar is `complementary` only while a panel is open.
- 2026-12-16: The visual snapshots render docs examples, so a docs-only change to a shared file (`apps/docs/src/examples/toolbar.ts`) changes every baseline while staying under the 1% tolerance. Re-record after any change to shared example files too, not only after library UI changes.
- 2026-12-16: A popover that focused itself only in `requestAnimationFrame` lost a key pressed straight after opening (Escape after a right-click stayed on the cell; `cell-menu.spec` failed 3 in 10). Focus on open, then again in the frame.
- 2026-12-16: Row hover and selected-row highlights never showed on data rows: the rules painted the row's wrapper, under the regions' opaque `bg-dg-bg`. Cells now paint them (`styles.css`). Check a highlight with a computed-style e2e, not by reading the CSS.
- 2026-12-16: A colour using an undefined variable (`var(--dg-header)`; the token is `--dg-header-bg`) computes to transparent without any error. An e2e for a colour must assert it isn't `rgba(0, 0, 0, 0)`, not only that it differs from a neighbour.
- 2026-12-16: `git stash push <untracked file>` fails, and a `git stash pop` chained after it with `;` pops an older stash instead. Never chain a pop after a push that can fail; toggle a test with `sed` and undo it.
- 2026-12-17: A parent that calls a ref action and re-renders in the same batch renders *before* the grid commits, so it reads the old ref (the docs example's "Save view" showed nothing). Ref state that app controls read must be live (getters on a latest-value ref) and its actions commit at once (`flushSync`), as `ref.views` does.
- 2026-12-17: Playwright's `locator.isVisible()` never waits (its `timeout` is ignored), so `master-detail.spec` decided "no nested grid" before the 300 ms orders loaded and failed under load. Wait for the loading state to end (`expect(…).toHaveCount(0)`), then count. And anything painted on `bg-dg-header` takes `text-dg-header-text`, never `text-dg-muted` (the sidebar strip was unreadable on dark headers; `sidebar-strip.spec` checks contrast).
- 2026-12-17: Playwright's headless Chromium hides scrollbars (`--hide-scrollbars`), so they take no room and scrollbar-width bugs pass every test. Turn the flag off per file (`test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })`, top level only), as `fit-scrollbars.spec` does. `fitColumns` grids keep `scrollbar-gutter: stable` so the fit can't loop with the scrollbars.
- 2026-12-17: `clientWidth` rounds to whole pixels, sometimes up: at 150% display scale (4K Windows) a 17.33px scrollbar leaves 1857.35px that it calls 1858, and `fitColumns` overflowed by a fraction, which Windows Chrome shows as a scrollbar (headless Linux doesn't). Fit to the floor of a block child's width (`innerWidth`); emulate with `deviceScaleFactor: 1.5` and a `::-webkit-scrollbar` of 17.33px.
- 2026-12-21: GitHub Pages serves an SPA's deep links through 404.html with status 404, so Google indexed only the home page. The docs build writes `<slug>.html` per route (`apps/docs/scripts/seo-pages.ts`), which Pages serves at `/<slug>` with 200 (`<slug>/index.html` would 301 to a trailing slash), and the deploy prerenders their content (`pnpm --filter docs prerender`). A project site's robots.txt is ignored (only the host root's counts), so the sitemap is submitted in Search Console.
- 2026-12-21: `createBrowserRouter` reads the URL when it is created, so a URL rewrite in `main.tsx` (the `.html` cleanup) must run before it, or the first page is "Page not found".
- 2026-12-26: A nested grid sits inside the outer grid's scroll element and may reuse its row ids. Look rows up with `ownElement` (`components/ownElement.ts`), never `scrollRef.querySelector('[data-row-id=…]')`.
- 2026-12-26: TanStack Pacer cancels pending calls on unmount. For a write that must not be lost, pass `onUnmount: (d) => d.flush()`.
- 2026-12-26: Column renaming took the full bundle to 128.4 kB, so its limit went from 128 to 130 kB (the measured size, rounded up, plus 1 kB). Raise a limit only that way.
- 2026-12-27: The selection summary took the full bundle to 130.09 kB, so its limit went from 130 to 132 kB by the same rule.
- 2026-12-27: Export options took the full bundle to 132.08 kB, so its limit went from 132 to 134 kB by the same rule.
- 2026-12-27: After "select all" across pages, `excludedIds` holds only loaded rows: unticking a group excludes the ones loaded so far. Anything that fetches the selected rows must not do it for server groups or trees.
- 2026-12-27: vitest 5 keeps transformed modules in `node_modules/.vitest-cache`. After `use-local-core.mjs` links a second build of core they can still point at the first one, and two copies of core load (identity checks, warnings and `SCHEMA` fail). Run the tests with `--fsModuleCache=false` then.
- 2026-12-27: The grid drops unfinished filters (`isFilterEmpty`), so an editor that shows only `config.columnFilters` loses a condition chosen before its value. `ColumnFilter` keeps a draft, and sends the grid a filter only when it differs from the current one. A `<details open={derived}>` closes itself in the middle of an edit: keep the open state in the component and let the data only open it.
- 2026-12-27: A popover whose content grows while it is open has to be placed again (`ResizeObserver` in `Popover.tsx`), or it runs off the bottom of the window. A column's own `filterFn` gets the raw filter value and knows nothing about `join` and `more`: check `columnDef.filterFn !== 'grid'` together with `table.options.manualFiltering`.
- 2026-12-26: A closing menu gives focus back to its button in an effect cleanup. Something that opens from a menu item must take focus in an effect, not with `autoFocus`, or it is blurred at once.
- Earlier: CI e2e runs in `mcr.microsoft.com/playwright:v1.65.2-noble`; the image has no corepack, so the script installs pnpm with `npm i -g --prefix /tmp/pnpm`. Re-record visual baselines only inside that image.
- Earlier: changesets/action v2 renamed its inputs; npm publish from CI needs a token that can bypass 2FA; GitHub Pages must use "GitHub Actions" as its source (the Jekyll build fails).
- Earlier: `pkill` patterns can match and kill the shell running them. Stop processes by PID.

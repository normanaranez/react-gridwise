import { Link } from 'react-router';
import { Bento } from '../landing/Bento';
import { CodeToResult } from '../landing/CodeToResult';
import { Community } from '../landing/Community';
import { Comparison } from '../landing/Comparison';
import { Frameworks } from '../landing/Frameworks';
import { Hero } from '../landing/Hero';
import { LazyMount } from '../landing/LazyMount';
import { PerfShowcase } from '../landing/PerfShowcase';
import { Reveal } from '../landing/Reveal';
import { Sponsors } from '../landing/Sponsors';
import { FeatureTour } from './FeatureTour';
import { StyledShowcase } from './StyledShowcase';
import './overview.css';

const FEATURES: { title: string; items: { to: string; name: string; text: string }[] }[] = [
  {
    title: 'Data',
    items: [
      { to: '/features/virtualization', name: 'Virtualization', text: 'Only visible rows and columns are rendered.' },
      { to: '/features/infinite-scroll', name: 'Infinite scroll', text: 'Load pages from any API, with React Query support.' },
      { to: '/features/pagination', name: 'Pagination', text: 'Page buttons and page sizes, for client or server data.' },
      { to: '/features/tree-data', name: 'Tree data', text: 'Folders, org charts and other nested rows.' },
      { to: '/features/export', name: 'Export', text: 'CSV and Excel, with grouped headers.' },
    ],
  },
  {
    title: 'Columns',
    items: [
      { to: '/features/grouped-columns', name: 'Grouped columns', text: 'Nested headers that move as a unit.' },
      { to: '/features/drag-and-drop', name: 'Drag and drop', text: 'Reorder columns; groups stay together.' },
      { to: '/features/pinning', name: 'Pinning', text: 'Freeze columns to either side.' },
      { to: '/features/sidebar', name: 'Columns sidebar', text: 'Show, hide and find columns.' },
    ],
  },
  {
    title: 'Finding rows',
    items: [
      { to: '/features/sorting', name: 'Sorting', text: 'Multi-column, on the client or the server.' },
      { to: '/features/filtering', name: 'Filtering', text: 'Text, number, date and set filters, plus quick search.' },
      { to: '/features/row-selection', name: 'Row selection', text: 'Checkboxes and select-all across pages.' },
      { to: '/features/cell-range', name: 'Cell ranges', text: 'Select cells and copy them like a spreadsheet.' },
    ],
  },
  {
    title: 'Fitting in',
    items: [
      { to: '/theming', name: 'Theming', text: 'Tokens, dark mode, densities and five presets.' },
      { to: '/features/persistence', name: 'Persistence', text: 'Save layouts, with undo and redo.' },
      { to: '/features/i18n-rtl', name: 'i18n and RTL', text: 'Every string translatable; right-to-left layouts.' },
      { to: '/hotkeys', name: 'Keyboard', text: 'Full keyboard use and configurable hotkeys.' },
    ],
  },
];

export function Overview() {
  return (
    <div className="ov">
      <Hero />
      <Bento />
      <PerfShowcase />
      <CodeToResult />

      <section className="ov-section" aria-labelledby="style-it">
        <div className="ov-container">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="ov-eyebrow">Theming</p>
            <h2 id="style-it" className="ov-h2 mt-3">
              Make it look like <span className="gw-gradient-text">your product</span>
            </h2>
            <p className="ov-lead mt-4">
              These two grids are the same component as the one at the top. Only theme tokens and cell renderers change, and both live
              in your code, not in the library.
            </p>
          </Reveal>
          <div className="mt-12">
            <LazyMount height={500} label="styled grids">
              <StyledShowcase />
            </LazyMount>
          </div>
        </div>
      </section>

      <Comparison />

      <Frameworks />

      <section className="ov-section" aria-labelledby="included">
        <div className="ov-container">
          <Reveal className="max-w-2xl">
            <p className="ov-eyebrow">Features</p>
            <h2 id="included" className="ov-h2 mt-3">
              What&apos;s included
            </h2>
          </Reveal>
          <div className="ov-features mt-10">
            {FEATURES.map((group, n) => (
              <Reveal key={group.title} delay={n}>
                <h3>{group.title}</h3>
                <ul>
                  {group.items.map((item) => (
                    <li key={item.to}>
                      <Link to={item.to}>{item.name}</Link>
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="ov-section pt-0" aria-labelledby="everything">
        <div className="ov-container">
          <Reveal className="max-w-2xl">
            <h2 id="everything" className="ov-h2">
              Everything switched on
            </h2>
            <p className="ov-lead mt-4">
              Try every feature here, without opening the docs. The first grid groups rows, edits cells, fills ranges and saves views; the
              other tabs show tree data with row drag, master-detail and 100,000 rows from a server. Open the code to see the props.
            </p>
          </Reveal>
          <LazyMount height={680} label="feature tour">
            <FeatureTour />
          </LazyMount>
        </div>
      </section>

      <Sponsors />
      <Community />
    </div>
  );
}

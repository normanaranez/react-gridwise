import { Link } from 'react-router';
import { CURRENT_FRAMEWORK, frameworkCount, FRAMEWORKS, listNames } from '../../brand/frameworks';
import { FrameworkIcon } from '../site/FrameworkIcon';
import { Reveal } from './Reveal';

export function Frameworks() {
  return (
    <section className="ov-section" aria-labelledby="frameworks">
      <div className="ov-container">
        <Reveal className="max-w-2xl">
          <p className="ov-eyebrow">Frameworks</p>
          <h2 id="frameworks" className="ov-h2 mt-3">
            One grid, {frameworkCount} frameworks
          </h2>
          <p className="ov-lead mt-4">
            GridWise is built natively for {listNames(FRAMEWORKS)} on the same TanStack core. The features, the config format and the docs
            match, so a team can switch frameworks without learning a new grid.
          </p>
        </Reveal>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FRAMEWORKS.map((f, n) => {
            const current = f.id === CURRENT_FRAMEWORK;
            const docsLabel = `${f.name} docs`;
            return (
              <Reveal as="li" key={f.id} delay={n} className="flex flex-col gap-4 rounded-2xl border border-line bg-page p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl border border-line bg-surface">
                    <FrameworkIcon id={f.id} size={24} />
                  </span>
                  <div>
                    <h3 className="font-display text-lg font-bold text-heading">{f.name}</h3>
                    <p className="font-mono text-xs text-fg-muted">{f.pkg}</p>
                  </div>
                  {current ? (
                    <span className="ms-auto rounded-full border border-line px-2 py-0.5 text-[11px] font-semibold text-fg-muted">You&apos;re here</span>
                  ) : null}
                </div>
                <code className="block overflow-x-auto rounded-[var(--radius-control)] border border-line bg-surface px-3 py-2 font-mono text-xs text-heading">
                  npm install {f.pkg}
                </code>
                <div className="mt-auto flex flex-wrap gap-2">
                  {current ? (
                    <Link to="/getting-started" className="ov-btn ov-btn-secondary">
                      {docsLabel}
                    </Link>
                  ) : (
                    <a href={`${f.docs}getting-started`} className="ov-btn ov-btn-secondary">
                      {docsLabel}
                    </a>
                  )}
                  <a href={f.repo} target="_blank" rel="noreferrer" className="ov-btn ov-btn-secondary" aria-label={`${f.name} source on GitHub`}>
                    GitHub
                  </a>
                </div>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

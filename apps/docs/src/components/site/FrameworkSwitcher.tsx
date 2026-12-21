import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { CURRENT_FRAMEWORK, FRAMEWORKS } from '../../brand/frameworks';
import { FrameworkIcon } from './FrameworkIcon';

const current = FRAMEWORKS.find((f) => f.id === CURRENT_FRAMEWORK)!;

/**
 * One button showing this site's framework; it opens a list of every framework
 * (from `FRAMEWORKS`, so adding one needs no change here), each linking to the
 * page you're on in that framework's docs. The sites share their paths.
 */
export function FrameworkSwitcher({ className = '', align = 'start' }: { className?: string; align?: 'start' | 'end' }) {
  const { pathname, hash } = useLocation();
  // Open for one path only, so navigating (the list's own link included) closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (next: boolean) => setOpenOn(next ? pathname : null);
  const root = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const path = pathname.replace(/^\//, '') + hash;

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpenOn(null);
    };
    // On the document, because clicking the list's own text leaves focus on the body; in the capture
    // phase, so stopping it keeps a drawer around the switcher from closing too.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOpenOn(null);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  return (
    <nav
      ref={root}
      aria-label="Framework"
      className={`relative ${className}`}
      onBlur={(e) => {
        // Only when focus moves to something else: clicking the list's own text blurs to nothing
        // (outside clicks are handled on pointerdown).
        const next = e.relatedTarget as Node | null;
        if (open && next && !root.current?.contains(next)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        title="Switch framework"
        onClick={() => setOpen(!open)}
        className="flex h-9 items-center gap-1.5 rounded-[var(--radius-control)] border border-line bg-page px-2.5 text-sm font-semibold text-heading transition-colors hover:bg-hover"
      >
        <FrameworkIcon id={current.id} size={16} />
        {current.name}
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden focusable={false} className={`text-fg-muted transition-transform ${open ? 'rotate-180' : ''}`}>
          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <div
          id={listId}
          className={`absolute top-full z-50 mt-2 w-64 rounded-xl border border-line bg-page p-1.5 shadow-lg ${align === 'end' ? 'end-0' : 'start-0'}`}
        >
          <p className="px-2.5 pt-1.5 pb-2 text-xs font-bold tracking-wider text-fg-muted uppercase">GridWise for</p>
          <ul className="flex flex-col gap-0.5">
            {FRAMEWORKS.map((f) => {
              const isCurrent = f.id === CURRENT_FRAMEWORK;
              const className = `flex items-center gap-3 rounded-lg px-2.5 py-2 transition-colors hover:bg-hover ${isCurrent ? 'bg-hover' : ''}`;
              const body = (
                <>
                  <FrameworkIcon id={f.id} size={20} />
                  <span className="flex min-w-0 flex-col">
                    <span className="text-sm font-semibold text-heading">{f.name}</span>
                    <span className="truncate font-mono text-[11px] text-fg-muted">{f.pkg}</span>
                  </span>
                  {isCurrent ? (
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden focusable={false} className="ms-auto text-link">
                      <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : null}
                </>
              );
              return (
                <li key={f.id}>
                  {isCurrent ? (
                    <Link to={pathname + hash} aria-current="page" className={className} onClick={() => setOpen(false)}>
                      {body}
                    </Link>
                  ) : (
                    <a href={f.docs + path} className={className}>
                      {body}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </nav>
  );
}

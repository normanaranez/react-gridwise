import type { ReactNode } from 'react';
import type { FrameworkId } from '../../brand/frameworks';

/**
 * Simplified framework marks in their brand colours. Keyed by `FrameworkId`, so
 * adding a framework to `FRAMEWORKS` fails to compile until it has a mark here.
 */
const MARKS: Record<FrameworkId, { viewBox: string; body: ReactNode }> = {
  react: {
    viewBox: '-12 -12 24 24',
    body: (
      <g fill="none" stroke="#149ECA" strokeWidth="1.3">
        <circle r="2" fill="#149ECA" stroke="none" />
        <ellipse rx="10.5" ry="4.2" />
        <ellipse rx="10.5" ry="4.2" transform="rotate(60)" />
        <ellipse rx="10.5" ry="4.2" transform="rotate(120)" />
      </g>
    ),
  },
  vue: {
    viewBox: '0 0 24 21',
    body: (
      <>
        <path fill="#41B883" d="M14.8 0 12 4.8 9.2 0H0l12 20.8L24 0z" />
        <path fill="#35495E" d="M14.8 0 12 4.8 9.2 0H4.8L12 12.5 19.2 0z" />
      </>
    ),
  },
  angular: {
    viewBox: '0 0 24 24',
    body: (
      <>
        <path fill="#DD0031" d="M12 1 2 4.6l1.5 13.2L12 22.5l8.5-4.7L22 4.6z" />
        <path fill="#fff" d="M12 3.6 5.8 17.4h2.3l1.2-3.1h5.4l1.2 3.1h2.3zm-1.8 8.9L12 8.2l1.8 4.3z" />
      </>
    ),
  },
};

export function FrameworkIcon({ id, size = 16 }: { id: FrameworkId; size?: number }) {
  const mark = MARKS[id];
  return (
    <svg viewBox={mark.viewBox} width={size} height={size} aria-hidden focusable={false} className="shrink-0">
      {mark.body}
    </svg>
  );
}

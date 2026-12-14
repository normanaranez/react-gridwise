'use client';
import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export interface StickyStacks {
  top: number;
  bottom: number;
}

/**
 * Heights of the sticky blocks at the top (header, pinned top rows) and bottom
 * (pinned bottom rows, totals) of the scroll element, measured because borders
 * and header rows make them differ from a multiple of the row height.
 */
export function useStickyStacks(scrollRef: RefObject<HTMLElement | null>, deps: unknown[]): StickyStacks {
  const [size, setSize] = useState<StickyStacks>({ top: 0, bottom: 0 });
  useIsomorphicLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const find = (side: string) => el.querySelector<HTMLElement>(`:scope > [data-dg-sticky="${side}"]`);
    const measure = () => {
      const next = { top: find('top')?.offsetHeight ?? 0, bottom: find('bottom')?.offsetHeight ?? 0 };
      setSize((prev) => (prev.top === next.top && prev.bottom === next.bottom ? prev : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    for (const side of ['top', 'bottom']) {
      const node = find(side);
      if (node) observer.observe(node);
    }
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return size;
}

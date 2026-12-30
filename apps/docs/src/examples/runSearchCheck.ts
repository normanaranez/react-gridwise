/**
 * Times a search in a grid until the right rows are on screen, with the feed paused
 * and with it running. It works on the page like a user does (types in the search
 * box, reads the rows), so it needs nothing from the grid or the framework.
 */

export type Mode = 'paused' | 'live';

export interface Observed {
  /** Rows the grid's footer says it shows ("6 of 100,000 rows"), or null without a grid. */
  rowCount: number | null;
  /** Symbols in the rendered rows, at most 10. */
  symbols: string[];
}

export interface Sample {
  mode: Mode;
  passed: boolean;
  /** From typing to the first frame with the right rows. Includes the search box's debounce. */
  timeToCorrectMs: number | null;
  longestFrameGapMs: number | null;
  /** Null when the browser has no Long Tasks API. */
  longTaskCount: number | null;
  /** Time over 50 ms, summed over the long tasks. Null when unsupported. */
  longTaskBlockingMs: number | null;
  /** Rows the feed changed while this sample was measured. */
  rowUpdatesApplied: number;
  observed: Observed;
  error?: string;
}

export interface CheckResult {
  status: 'complete' | 'incomplete';
  reason?: string;
  effectiveRowCount: number | null;
  unsupported: string[];
  samples: Sample[];
}

export interface CheckOptions {
  /** Contains the grid and its search box. */
  root: HTMLElement;
  rowCount: number;
  searchTerm: string;
  expected: { rowCount: number; symbols: string[] };
  samplesPerMode: number;
  /** Every sample is measured for this long, also after the right rows appeared. */
  windowMs: number;
  startFeed: () => void;
  stopFeed: () => void;
  /** Total rows changed by the feed so far. */
  updatesApplied: () => number;
  signal: AbortSignal;
  onSample: (number: number, mode: Mode) => void;
}

const READY_TIMEOUT_MS = 10_000;
const LONG_TASK_MS = 50;
/** Idle time before each sample. The work of clearing the last search isn't part of it. */
const SETTLE_MS = 500;

const round1 = (n: number) => Math.round(n * 10) / 10;
const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Waits for the next frame; rejects when the run is stopped (a hidden tab gets no frames). */
export function nextFrame(signal: AbortSignal): Promise<number> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const onAbort = () => {
      cancelAnimationFrame(id);
      reject(signal.reason);
    };
    const id = requestAnimationFrame(() => {
      signal.removeEventListener('abort', onAbort);
      resolve(performance.now());
    });
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function observe(root: HTMLElement): Observed {
  const footer = Array.from(root.querySelectorAll('[aria-live="polite"]'), (el) => /([\d,]+) of [\d,]+ rows/.exec(el.textContent ?? '')).find(Boolean);
  const cells = root.querySelectorAll('[data-row-id] [role="gridcell"][data-col-id="symbol"]');
  return {
    rowCount: footer ? Number(footer[1]!.replaceAll(',', '')) : null,
    symbols: Array.from(cells).slice(0, 10).map((c) => c.textContent ?? ''),
  };
}

/** Sets the search box's text like typing does, so the grid's own debounce applies. */
function search(root: HTMLElement, text: string) {
  const input = root.querySelector<HTMLInputElement>('input[type="search"]');
  if (!input) throw new Error('No search box found');
  // The prototype's setter, because React ignores a value set on the element itself.
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

async function waitFor(ready: () => boolean, signal: AbortSignal, error: string) {
  const start = performance.now();
  while (!ready()) {
    if ((await nextFrame(signal)) - start > READY_TIMEOUT_MS) throw new Error(error);
  }
}

export async function runSearchCheck(options: CheckOptions): Promise<CheckResult> {
  const { root, rowCount, searchTerm, expected, samplesPerMode, windowMs, startFeed, stopFeed, updatesApplied, signal, onSample } = options;
  const result: CheckResult = { status: 'complete', effectiveRowCount: null, unsupported: [], samples: [] };

  const longTasks: PerformanceEntry[] = [];
  const hasLongTasks = typeof PerformanceObserver !== 'undefined' && !!PerformanceObserver.supportedEntryTypes?.includes('longtask');
  const observer = hasLongTasks ? new PerformanceObserver((list) => longTasks.push(...list.getEntries())) : null;
  if (observer) observer.observe({ entryTypes: ['longtask'] });
  else result.unsupported.push('longtask');

  const isCorrect = (seen: Observed) =>
    seen.rowCount === expected.rowCount && seen.symbols.join() === expected.symbols.slice(0, 10).join();

  async function measure(mode: Mode): Promise<Sample> {
    const sample: Sample = {
      mode,
      passed: false,
      timeToCorrectMs: null,
      longestFrameGapMs: null,
      longTaskCount: null,
      longTaskBlockingMs: null,
      rowUpdatesApplied: 0,
      observed: { rowCount: null, symbols: [] },
    };
    try {
      search(root, '');
      await waitFor(() => observe(root).rowCount === rowCount, signal, 'The grid did not go back to all rows');
      const settled = performance.now() + SETTLE_MS;
      while ((await nextFrame(signal)) < settled);
      if (mode === 'live') {
        const before = updatesApplied();
        startFeed();
        await waitFor(() => updatesApplied() > before, signal, 'The feed did not start');
      }

      const updatesBefore = updatesApplied();
      const start = performance.now();
      let last = start;
      try {
        search(root, searchTerm);
        while (last - start < windowMs) {
          const now = await nextFrame(signal);
          sample.longestFrameGapMs = round1(Math.max(sample.longestFrameGapMs ?? 0, now - last));
          last = now;
          sample.observed = observe(root);
          const correct = isCorrect(sample.observed);
          if (correct && sample.timeToCorrectMs === null) sample.timeToCorrectMs = round1(now - start);
          else if (!correct && sample.timeToCorrectMs !== null) sample.error ??= 'The right rows appeared, then changed again';
        }
      } finally {
        sample.rowUpdatesApplied = updatesApplied() - updatesBefore;
        if (observer) {
          longTasks.push(...observer.takeRecords());
          const during = longTasks.filter((t) => t.startTime < last && t.startTime + t.duration > start);
          sample.longTaskCount = during.length;
          sample.longTaskBlockingMs = round1(during.reduce((sum, t) => sum + Math.max(0, t.duration - LONG_TASK_MS), 0));
        }
      }
      if (sample.timeToCorrectMs === null) {
        sample.error = `Expected ${expected.rowCount} row(s), saw ${sample.observed.rowCount ?? 'no grid'} after ${windowMs} ms`;
      }
      sample.passed = !sample.error;
    } catch (e) {
      sample.error = messageOf(e);
    } finally {
      stopFeed();
    }
    return sample;
  }

  try {
    await waitFor(() => observe(root).rowCount !== null, signal, 'The grid did not appear');
    result.effectiveRowCount = observe(root).rowCount;
    // Taking turns, so a browser that warms up or slows down affects both modes alike.
    for (let i = 0; i < samplesPerMode; i++) {
      for (const mode of ['paused', 'live'] as const) {
        signal.throwIfAborted();
        onSample(result.samples.length + 1, mode);
        result.samples.push(await measure(mode));
      }
    }
    signal.throwIfAborted();
  } catch (e) {
    result.status = 'incomplete';
    result.reason = messageOf(e);
  } finally {
    observer?.disconnect();
  }
  return result;
}

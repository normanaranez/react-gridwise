import { useEffect, useRef, useState } from 'react';
import { DataGrid, type GridColumnDef } from '@gridwise/react';
import { version } from '../../../../packages/datagrid/package.json';
import { createFeed, createQuotes, FEED_SEED, ROWS_SEED, type Quote } from '../components/overview/market';
import { runSearchCheck, type CheckResult, type Mode, type Sample } from './runSearchCheck';

const ROW_OPTIONS = [10_000, 100_000];
const RATE_OPTIONS = [200, 2_000, 10_000];
const TICK_MS = 100;
const SAMPLES_PER_MODE = 5;
const WINDOW_MS = 2_000;
const SEARCH_TERM = 'AAA';

const money = (v: unknown) => (v as number).toFixed(2);
const number = { dataType: 'number', filterType: 'number' } as const;
const columns: GridColumnDef<Quote>[] = [
  { accessorKey: 'symbol', header: 'Symbol', size: 110 },
  { accessorKey: 'name', header: 'Company', size: 170 },
  { accessorKey: 'sector', header: 'Sector', size: 120 },
  { accessorKey: 'price', header: 'Price', size: 100, meta: { ...number, valueFormatter: money } },
  { accessorKey: 'change', header: 'Change', size: 100, meta: { ...number, valueFormatter: money } },
  { accessorKey: 'bid', header: 'Bid', size: 100, meta: { ...number, valueFormatter: money } },
  { accessorKey: 'ask', header: 'Ask', size: 100, meta: { ...number, valueFormatter: money } },
  { accessorKey: 'volume', header: 'Volume', size: 120, meta: number },
];

const whole = new Intl.NumberFormat('en-US');
const MODE_LABEL: Record<Mode, string> = { paused: 'Paused', live: 'Live feed' };

function buildReceipt(result: CheckResult, rowCount: number, rowUpdatesPerSecond: number, expected: { rowCount: number; symbols: string[] }) {
  return {
    recipe: 'gridwise-search-under-load',
    recipeVersion: 1,
    library: { name: '@gridwise/react', version, build: import.meta.env.PROD ? 'production' : 'development' },
    date: new Date().toISOString(),
    settings: {
      seeds: { rows: ROWS_SEED, feed: FEED_SEED },
      rowCount,
      rowUpdatesPerSecond,
      tickMs: TICK_MS,
      samplesPerMode: SAMPLES_PER_MODE,
      windowMs: WINDOW_MS,
      searchTerm: SEARCH_TERM,
    },
    environment: {
      userAgent: navigator.userAgent,
      logicalCores: navigator.hardwareConcurrency,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      devicePixelRatio: window.devicePixelRatio,
    },
    expected,
    ...result,
  };
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = values.toSorted((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

const ms = (n: number | null) => (n === null ? '–' : `${Math.round(n)} ms`);

function ResultRow({ mode, samples, longTasks }: { mode: Mode; samples: Sample[]; longTasks: boolean }) {
  const own = samples.filter((s) => s.mode === mode);
  const times = own.filter((s) => s.passed).map((s) => s.timeToCorrectMs!);
  const worst = (values: (number | null)[]) => {
    const known = values.filter((v) => v !== null);
    return known.length ? Math.max(...known) : null;
  };
  const cell = 'py-1.5 pe-4 tabular-nums';
  return (
    <tr className="border-t border-line">
      <th scope="row" className="py-1.5 pe-4 text-start font-semibold">{MODE_LABEL[mode]}</th>
      <td className={cell}>{times.length} of {own.length}</td>
      <td className={cell}>{ms(median(times))}</td>
      <td className={cell}>{ms(worst(times))}</td>
      <td className={cell}>{ms(worst(own.map((s) => s.longestFrameGapMs)))}</td>
      <td className={cell}>{longTasks ? ms(worst(own.map((s) => s.longTaskBlockingMs))) : 'Not supported'}</td>
      <td className={cell}>{whole.format(own.reduce((sum, s) => sum + s.rowUpdatesApplied, 0))}</td>
    </tr>
  );
}

// Searches a 100k-row grid with its feed paused and running, and times each search
// until the right rows are on screen. Compare runs on one machine, not across machines.
export default function SearchCheck() {
  const [rowCount, setRowCount] = useState(100_000);
  const [rate, setRate] = useState(2_000);
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [run, setRun] = useState(0);
  const [progress, setProgress] = useState('');
  const [running, setRunning] = useState(false);
  const [receipt, setReceipt] = useState<ReturnType<typeof buildReceipt> | null>(null);
  const [copy, setCopy] = useState<'idle' | 'copied' | 'failed'>('idle');
  const gridArea = useRef<HTMLDivElement>(null);
  const controller = useRef<AbortController>(null);

  // Hidden tabs get no frames, so a run can't go on there.
  useEffect(() => {
    const onVisibility = () => document.hidden && controller.current?.abort(new Error('The tab was hidden'));
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      controller.current?.abort(new Error('The page was closed'));
    };
  }, []);

  const start = async () => {
    const abort = new AbortController();
    controller.current = abort;
    setRunning(true);
    setReceipt(null);
    setCopy('idle');
    setProgress('Loading rows…');

    // The same seeds every run: same rows, same updates in the same order.
    let latest = createQuotes(rowCount);
    const feed = createFeed();
    const matches = latest.filter((q) => q.symbol.includes(SEARCH_TERM));
    const expected = { rowCount: matches.length, symbols: matches.map((q) => q.symbol) };
    let applied = 0;
    let timer: number | undefined;
    setQuotes(latest);
    setRun((n) => n + 1); // a new grid, without the last run's search

    const result = await runSearchCheck({
      root: gridArea.current!,
      rowCount,
      searchTerm: SEARCH_TERM,
      expected,
      samplesPerMode: SAMPLES_PER_MODE,
      windowMs: WINDOW_MS,
      startFeed: () => {
        timer = window.setInterval(() => {
          const step = feed(latest, Math.round((rate * TICK_MS) / 1000), performance.now());
          latest = step.quotes;
          applied += step.applied;
          setQuotes(latest);
        }, TICK_MS);
      },
      stopFeed: () => window.clearInterval(timer),
      updatesApplied: () => applied,
      signal: abort.signal,
      onSample: (n, mode) => setProgress(`Sample ${n} of ${SAMPLES_PER_MODE * 2}: ${MODE_LABEL[mode].toLowerCase()}`),
    });

    setReceipt(buildReceipt(result, rowCount, rate, expected));
    setProgress(result.status === 'complete' ? 'Finished' : `Incomplete: ${result.reason}`);
    setRunning(false);
  };

  const json = receipt ? JSON.stringify(receipt, null, 2) : '';
  const copyJson = () => navigator.clipboard.writeText(json).then(() => setCopy('copied'), () => setCopy('failed'));

  const control = 'rounded-md border border-zinc-300 bg-transparent px-3 py-1.5 text-sm disabled:opacity-50 dark:border-zinc-700';
  const option = 'dark:bg-zinc-900';
  return (
    <div className="text-sm">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2">
          Rows
          <select className={control} value={rowCount} disabled={running} onChange={(e) => setRowCount(Number(e.target.value))}>
            {ROW_OPTIONS.map((n) => <option key={n} value={n} className={option}>{whole.format(n)}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2">
          Row updates per second
          <select className={control} value={rate} disabled={running} onChange={(e) => setRate(Number(e.target.value))}>
            {RATE_OPTIONS.map((n) => <option key={n} value={n} className={option}>{whole.format(n)}</option>)}
          </select>
        </label>
        {running ? (
          <button type="button" className={control} onClick={() => controller.current?.abort(new Error('Stopped by the user'))}>Stop</button>
        ) : (
          <button type="button" className={control} onClick={() => void start()}>Run check</button>
        )}
        <span role="status" data-check-status>{progress}</span>
      </div>

      {receipt ? (
        <div className="mb-3">
          <div className="overflow-x-auto" role="region" aria-label="Results" tabIndex={0}>
            <table className="w-full whitespace-nowrap text-start">
              <thead>
                <tr>
                  {['Feed', 'Correct', 'Median time', 'Slowest', 'Longest frame gap', 'Worst blocking', 'Rows updated'].map((h) => (
                    <th key={h} scope="col" className="py-1.5 pe-4 text-start font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(['paused', 'live'] as const).map((mode) => (
                  <ResultRow key={mode} mode={mode} samples={receipt.samples} longTasks={!receipt.unsupported.includes('longtask')} />
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" className={control} onClick={() => void copyJson()}>{copy === 'copied' ? 'Copied' : 'Copy JSON'}</button>
            {copy === 'failed' ? <span role="alert">Copying was blocked. Open the receipt and copy it by hand.</span> : null}
          </div>
          <details className="mt-3">
            <summary>Receipt</summary>
            <pre data-receipt tabIndex={0} className="max-h-80 overflow-auto text-xs">{json}</pre>
          </details>
        </div>
      ) : null}

      <div ref={gridArea}>
        {quotes ? <DataGrid key={run} columns={columns} data={quotes} getRowId={(q) => q.id} height={420} aria-label="Search check (mock data)" /> : null}
      </div>
    </div>
  );
}

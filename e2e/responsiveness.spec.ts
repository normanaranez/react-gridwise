import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { createFeed, createQuotes } from '../apps/docs/src/components/overview/market';
import { exampleSection } from './helpers';

const TITLE = 'Responsiveness under load';

/** Opens the check with the smaller data set, so the tests don't depend on a fast machine. */
async function openCheck(page: Page) {
  await page.goto('/performance');
  const check = exampleSection(page, TITLE);
  await check.getByRole('combobox', { name: 'Rows', exact: true }).selectOption('10000');
  return check;
}

async function receiptOf(check: ReturnType<typeof exampleSection>) {
  return JSON.parse((await check.locator('[data-receipt]').textContent())!);
}

test.describe('the mock market feed', () => {
  test('gives the same updates again when it restarts from the same seed', () => {
    const run = () => {
      const feed = createFeed();
      let quotes = createQuotes(500);
      const applied: number[] = [];
      for (let t = 0; t < 5; t++) {
        const step = feed(quotes, 50, t);
        quotes = step.quotes;
        applied.push(step.applied);
      }
      return { quotes, applied };
    };
    expect(run()).toEqual(run());
  });

  test('counts the rows it really changed, not the ones it was asked to change', () => {
    const before = createQuotes(10);
    // 200 changes over 10 rows: a row that changes twice in one step is one updated row.
    const { quotes, applied } = createFeed()(before, 200, 1);
    expect(applied).toBe(quotes.filter((q, i) => q !== before[i]).length);
    expect(applied).toBeLessThanOrEqual(10);
    expect(applied).toBeGreaterThan(0);
  });
});

test('the check measures a search with the feed paused and live, and writes a receipt', async ({ page, context }) => {
  test.setTimeout(120_000);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const check = await openCheck(page);
  await check.getByRole('button', { name: 'Run check' }).click();
  await expect(check.locator('[data-check-status]')).toContainText('Finished', { timeout: 90_000 });

  const receipt = await receiptOf(check);
  expect(receipt).toMatchObject({
    status: 'complete',
    settings: { rowCount: 10_000, searchTerm: 'AAA', seeds: { rows: 7, feed: 42 } },
    effectiveRowCount: 10_000,
    expected: { rowCount: 1, symbols: ['AAA'] },
    unsupported: [],
  });
  expect(receipt.library.version).toMatch(/^\d+\.\d+\.\d+/);
  expect(receipt.samples).toHaveLength(receipt.settings.samplesPerMode * 2);
  for (const s of receipt.samples) {
    expect(s).toMatchObject({ passed: true, observed: { rowCount: 1, symbols: ['AAA'] } });
    expect(s.timeToCorrectMs).toBeGreaterThan(0);
    expect(s.longestFrameGapMs).toBeGreaterThan(0);
    expect(s.longTaskBlockingMs).toBeGreaterThanOrEqual(0);
    if (s.mode === 'paused') expect(s.rowUpdatesApplied).toBe(0);
    else expect(s.rowUpdatesApplied).toBeGreaterThan(0);
  }

  await check.getByRole('button', { name: 'Copy JSON' }).click();
  await expect(check.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual(receipt);

  const axe = await new AxeBuilder({ page }).include(`section[aria-labelledby="responsiveness-under-load"]`).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
});

test('a search that never shows the right rows is kept as a failed sample', async ({ page }) => {
  test.setTimeout(120_000);
  // The grid never hears the typing, so it keeps showing every row.
  await page.addInitScript(() =>
    window.addEventListener('input', (e) => (e.target as HTMLElement).getAttribute('type') === 'search' && e.stopImmediatePropagation(), true),
  );
  const check = await openCheck(page);
  await check.getByRole('button', { name: 'Run check' }).click();
  await expect(check.locator('[data-check-status]')).toContainText('Finished', { timeout: 90_000 });
  const receipt = await receiptOf(check);
  expect(receipt.samples).toHaveLength(receipt.settings.samplesPerMode * 2);
  expect(receipt.samples[0]).toMatchObject({ passed: false, timeToCorrectMs: null, observed: { rowCount: 10_000 } });
  await expect(check.getByRole('row', { name: /Paused/ })).toContainText('0 of 5');
});

test('stopping keeps the samples so far and marks the run incomplete', async ({ page }) => {
  const check = await openCheck(page);
  await check.getByRole('button', { name: 'Run check' }).click();
  await expect(check.locator('[data-check-status]')).toContainText('Sample 2', { timeout: 30_000 });
  await check.getByRole('button', { name: 'Stop' }).click();
  await expect(check.locator('[data-check-status]')).toContainText('Incomplete');
  const receipt = await receiptOf(check);
  expect(receipt).toMatchObject({ status: 'incomplete', reason: 'Stopped by the user' });
  expect(receipt.samples).toHaveLength(2);
  expect(receipt.samples[0]).toMatchObject({ passed: true });
  expect(receipt.samples[1]).toMatchObject({ passed: false, error: 'Stopped by the user' });
});

test('a browser without the Long Tasks API is reported, not shown as zero', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(PerformanceObserver, 'supportedEntryTypes', { get: () => ['mark', 'measure'] }));
  const check = await openCheck(page);
  await check.getByRole('button', { name: 'Run check' }).click();
  await expect(check.locator('[data-check-status]')).toContainText('Sample 2', { timeout: 30_000 });
  await check.getByRole('button', { name: 'Stop' }).click();
  await expect(check.locator('[data-receipt]')).toBeAttached();
  const receipt = await receiptOf(check);
  expect(receipt.unsupported).toEqual(['longtask']);
  expect(receipt.samples[0]).toMatchObject({ longTaskCount: null, longTaskBlockingMs: null });
  await expect(check.getByRole('row', { name: /Paused/ })).toContainText('Not supported');
});

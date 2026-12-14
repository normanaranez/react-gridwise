import { expect, test } from '@playwright/test';
import { openExample } from './helpers';

const PATH = '/features/pinned-rows';

test('pinned rows stay in view while the body scrolls', async ({ page }) => {
  const grid = await openExample(page, PATH, 'PinnedRows');
  const top = grid.locator('[data-pinned="top"]');
  const bottom = grid.locator('[data-pinned="bottom"]');
  await expect(top).toContainText('You');
  await expect(bottom).toContainText('Total');
  const before = await top.boundingBox();
  await grid.evaluate((el) => (el.scrollTop = 2000));
  await expect.poll(async () => (await top.boundingBox())?.y).toBe(before?.y);
  const box = await grid.boundingBox();
  const b = await bottom.boundingBox();
  expect(b!.y + b!.height).toBeLessThanOrEqual(box!.y + box!.height + 1);
  expect(b!.y).toBeGreaterThan(box!.y + box!.height - 3 * b!.height);
});

test('pinned row cells line up with the header when scrolled sideways', async ({ page }) => {
  const grid = await openExample(page, PATH, 'PinnedRows');
  await grid.evaluate((el) => (el.scrollLeft = 300));
  const header = grid.locator('[role="columnheader"][data-col-id="city"]');
  const cell = grid.locator('[data-pinned="top"] [data-col-id="city"]');
  await expect.poll(async () => Math.round((await cell.boundingBox())!.x)).toBe(Math.round((await header.boundingBox())!.x));
});

import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

for (const id of ['start', 'arch', 'rtl', 'verif', 'syn', 'pnr', 'signoff', 'tapeout', 'auto', 'bist', 'fpga']) test(`${id}: demo timings and screenshot`, async ({ page }) => {
  await open(page); await page.evaluate(i => __chipflow.travelTo(i), id);
  let t = Date.now(); await page.evaluate(i => __chipflow.demo(i, 'full'), id);  expect(Date.now() - t).toBeLessThan(3200 / 8 + 500);
  t = Date.now();     await page.evaluate(i => __chipflow.demo(i, 'short'), id); expect(Date.now() - t).toBeLessThan(1200 / 8 + 500);
  await page.screenshot({ path: `test-results/station-${id}.png` });
});
test('reduced motion: demos resolve at once', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage(); await open(page);
  await page.evaluate(() => __chipflow.setSpeed(1));
  const t = Date.now(); await page.evaluate(() => __chipflow.demo('verif', 'full')); expect(Date.now() - t).toBeLessThan(200);
});

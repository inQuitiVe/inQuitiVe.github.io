import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

test('first arrival at tape-out plays the finale once', async ({ page }) => {
  await open(page); await page.evaluate(() => __chipflow.travelTo('tapeout'));
  await expect.poll(() => page.evaluate(() => __chipflow.state().view)).toBe('finale-done');
  await page.screenshot({ path: 'test-results/finale.png' });
  await page.evaluate(() => __chipflow.travelTo('pnr')); await page.evaluate(() => __chipflow.travelTo('tapeout'));
  expect(await page.evaluate(() => __chipflow.state().finaleCount)).toBe(1);
});

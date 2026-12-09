import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

test('first arrival at tape-out plays the finale once', async ({ page }) => {
  await open(page); await page.evaluate(() => __chipflow.travelTo('tapeout'));
  await expect.poll(() => page.evaluate(() => __chipflow.state().view)).toBe('finale-done');
  await page.screenshot({ path: 'test-results/finale.png' });
  await page.evaluate(() => __chipflow.travelTo('pnr')); await page.evaluate(() => __chipflow.travelTo('tapeout'));
  expect(await page.evaluate(() => __chipflow.state().finaleCount)).toBe(1);
});

test('closing a card after the finale never leaves the bare wafer', async ({ page }) => {
  await open(page, '#tapeout');
  const view = () => page.evaluate(() => __chipflow.state().view);
  await expect.poll(view, { timeout: 30000 }).toBe('finale-done');
  const end = page.locator('#endcard');
  await expect(end).toBeVisible();
  // the stage card is put away: the wafer stays, and so does the card that says what to do next
  await page.click('#card [data-close]');
  await expect(page.locator('#card')).toBeHidden();
  expect(await view()).toBe('finale-done');
  await expect(end).toBeVisible();
  // About opens over the wafer and takes the end card's place; closing it gives the end card back
  await page.click('nav.top >> text=About');
  await expect(page.locator('#card')).toBeVisible();
  await page.click('#card [data-close]');
  expect(await view()).toBe('finale-done');
  await expect(end).toBeVisible();
  await end.locator('[data-act="again"]').click();
  await expect(end).toBeHidden();
  expect(await view()).not.toBe('finale-done');
});

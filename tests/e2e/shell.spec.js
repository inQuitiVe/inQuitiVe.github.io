import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

test('résumé is one click from the landing screen', async ({ page }) => {
  await open(page); const a = page.locator('a#resume'); await expect(a).toBeVisible();
  await expect(a).toHaveAttribute('href', 'assets/resume.pdf'); });
test('start the walk opens Architecture', async ({ page }) => {
  await open(page); await page.click('#intro >> text=Start the walk');
  await expect(page.locator('#card h2')).toHaveText('Architecture'); });
test('no horizontal overflow at 375 px and card is a bottom drawer', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 }); await open(page, '#syn');
  expect(await page.evaluate(() => document.scrollingElement.scrollWidth)).toBeLessThanOrEqual(375);
  const b = await page.locator('#card').boundingBox(); expect(b.y + b.height).toBeGreaterThan(800); });
test('reduced motion cuts the camera', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage(); await open(page);
  await page.evaluate(() => __chipflow.setSpeed(1));
  const t = Date.now(); await page.evaluate(() => __chipflow.travelTo('tapeout')); expect(Date.now() - t).toBeLessThan(500); });
test('no WebGL redirects to the text version', async ({ page }) => {   // Review Focus 5
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; });
  await page.goto('/'); await expect(page).toHaveURL(/portfolio\.html$/); });
test('context loss shows the text-version notice', async ({ page }) => {   // Review Focus 5
  await open(page); await page.evaluate(() => __chipflow.loseContext());
  await expect(page.locator('text=Read the text version')).toBeVisible(); });
test('on phones the drawer leaves the walker in view', async ({ page }) => {   // Task 10 review M2
  await page.setViewportSize({ width: 375, height: 812 }); await open(page, '#syn');
  await page.waitForFunction(() => !__chipflow.state().travelling); await page.waitForTimeout(1200);
  const p = await page.evaluate(() => { const s = __chipflow.state(); return __chipflow.toScreen(s.pos.x, 1.2, s.pos.z); });
  expect(p.y).toBeLessThan((await page.locator('#card').boundingBox()).y); });
test('a later tape-out arrival shows the end card', async ({ page }) => {
  await open(page); await page.evaluate(() => __chipflow.travelTo('tapeout'));
  await expect.poll(() => page.evaluate(() => __chipflow.state().view), { timeout: 20000 }).toBe('finale-done');
  await expect(page.locator('#endcard')).toBeVisible();
  await page.click('#endcard >> text=Walk again'); await expect(page.locator('#card h2')).toHaveText('Architecture');
  await expect(page.locator('#endcard')).toBeHidden(); });

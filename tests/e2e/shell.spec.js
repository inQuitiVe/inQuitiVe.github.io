import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

// the stage card opens when the walker arrives; the walk takes frames, and frames can be slow under load
const WALK = { timeout: 30000 };

test('résumé is one click from the landing screen', async ({ page }) => {
  await open(page); const a = page.locator('a#resume'); await expect(a).toBeVisible();
  await expect(a).toHaveAttribute('href', 'assets/resume.pdf'); });
test('start the walk opens Architecture', async ({ page }) => {
  await open(page); await page.click('#intro >> text=Start the walk');
  await expect(page.locator('#card h2')).toHaveText('Architecture', WALK); });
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
  await page.click('#endcard >> text=Walk again'); await expect(page.locator('#card h2')).toHaveText('Architecture', WALK);
  await expect(page.locator('#endcard')).toBeHidden(); });

// ---- Task 11 review fixes ----
const desktopOnly = () => test.skip(test.info().project.name === 'mobile', 'sets its own viewport; one run is enough');
test('WebGL1-only browsers go to the text version, keeping the deep link', async ({ page }) => {   // review11 I1
  desktopOnly();
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k === 'webgl2' ? null : g.call(this, k, ...a); }; });
  await page.goto('/#p=bci'); await expect(page).toHaveURL(/portfolio\.html#p=bci$/); });
for (const [w, h] of [[768, 1024], [375, 812]]) {
  test(`end card stays on screen and clear of the stage card at ${w}px`, async ({ page }) => {   // review11 I2, I3
    desktopOnly();
    await page.setViewportSize({ width: w, height: h }); await open(page, '#tapeout');
    await expect.poll(() => page.evaluate(() => __chipflow.state().view), { timeout: 20000 }).toBe('finale-done');
    const e = await page.locator('#endcard').boundingBox(), c = await page.locator('#card').boundingBox();
    expect(e.x).toBeGreaterThanOrEqual(0); expect(e.x + e.width).toBeLessThanOrEqual(w);
    expect(e.x < c.x + c.width && e.x + e.width > c.x && e.y < c.y + c.height && e.y + e.height > c.y).toBe(false);
    // on phones it sits just above the drawer, not over the chip in the middle of the picture
    if (w <= 720) expect(c.y - (e.y + e.height)).toBeLessThan(40);
  });
}
test('keyboard on the landing card hands focus to the stage card', async ({ page }) => {   // review11 I4
  await open(page); await page.focus('#intro [data-act="start"]'); await page.keyboard.press('Enter');
  await expect(page.locator('#card h2')).toHaveText('Architecture', WALK);
  expect(await page.evaluate(() => !!document.activeElement.closest('#card'))).toBe(true);
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => !__chipflow.state().travelling);
  expect(await page.evaluate(() => __chipflow.state().stageId)).toBe('arch'); });
test('a landscape phone keeps the die a usable size with the drawer open', async ({ page }) => {   // review11 I5
  desktopOnly();
  await page.setViewportSize({ width: 667, height: 375 }); await open(page, '#projects'); await page.waitForTimeout(800);
  const d = await page.evaluate(() => { const a = __chipflow.toScreen(-18, 0, -20), b = __chipflow.toScreen(26, 0, 24); return Math.hypot(a.x - b.x, a.y - b.y); });
  expect(d).toBeGreaterThan(150); });
test('opening About during a tape-out trip does not start the finale', async ({ page }) => {   // review11 M6
  await open(page); await page.click('[data-step="tapeout"]'); await page.click('nav.top >> text=About');
  await page.waitForFunction(() => !__chipflow.state().travelling); await page.waitForTimeout(1500);
  const s = await page.evaluate(() => __chipflow.state()); expect(s.view).toBe('about'); expect(s.finaleCount).toBe(0); });
test('without JavaScript only the résumé link is offered', async ({ browser }) => {   // review11 M8
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage(); await page.goto('/');
  await expect(page.locator('.noscript a[href="assets/resume.pdf"]')).toBeVisible();
  await expect(page.locator('#intro')).toBeHidden(); await expect(page.locator('#stepper')).toBeHidden(); });

test('the landing buttons work before the 3D view has loaded', async ({ page }) => {
  let release; const held = new Promise(r => { release = r; });
  await page.route('**/src/main.js', async r => { await held; await r.continue(); });
  await page.goto('/?test=1', { waitUntil: 'commit' });              // the page never finishes loading while the script is held
  await page.click('#intro >> text=Start the walk');                 // nothing but the page's own HTML is there yet
  expect(new URL(page.url()).hash).toBe('#arch');
  release();
  await page.waitForFunction(() => window.__chipflow); await page.evaluate(() => window.__chipflow.ready);
  await expect(page.locator('#card h2')).toHaveText('Architecture', WALK);
  await expect(page.locator('#intro')).toBeHidden();
});
test('Browse projects on the landing card is a link to the projects list', async ({ page }) => {
  await page.route('**/src/main.js', r => r.abort());
  await page.goto('/');
  await page.click('#intro >> text=Browse projects');
  expect(new URL(page.url()).hash).toBe('#projects');
});
test('a 3D view that fails to load points to the text version', async ({ page }) => {
  await page.route('**/src/main.js', r => r.abort());
  await page.goto('/');
  const lost = page.locator('#lost');
  await expect(lost).toBeVisible();
  await expect(lost.locator('a')).toHaveAttribute('href', 'portfolio.html');
});
test('an error while the 3D view starts up points to the text version', async ({ page }) => {
  await page.route('**/src/world/die.js', r => r.fulfill({ contentType: 'text/javascript', body: 'export function createDie() { throw new Error("boom"); }' }));
  await page.goto('/');
  await expect(page.locator('#lost')).toBeVisible();
});

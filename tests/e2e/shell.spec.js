import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

// the stage card opens when the walker arrives; the walk takes frames, and frames can be slow under load
const WALK = { timeout: 30000 };

test('résumé is one click from the landing screen', async ({ page }) => {
  await open(page); const a = page.locator('a#resume'); await expect(a).toBeVisible();
  await expect(a).toHaveAttribute('href', 'assets/resume.pdf'); });
test('start the walk opens the introduction', async ({ page }) => {
  await open(page); await page.click('#intro >> text=Start the walk');
  await expect(page.locator('#card h2')).toHaveText('Eric Chiu', WALK); });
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
  await expect(page.locator('#endcard .reach a')).toHaveCount(4); await expect(page.locator('#endcard .reach a').last()).toBeInViewport({ ratio: 1 });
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
  await expect(page.locator('#card h2')).toHaveText('Eric Chiu', WALK);
  expect(await page.evaluate(() => !!document.activeElement.closest('#card'))).toBe(true);
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => !__chipflow.state().travelling);
  expect(await page.evaluate(() => __chipflow.state().stageId)).toBe('start'); });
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
  expect(new URL(page.url()).hash).toBe('#start');
  release();
  await page.waitForFunction(() => window.__chipflow); await page.evaluate(() => window.__chipflow.ready);
  await expect(page.locator('#card h2')).toHaveText('Eric Chiu', WALK);
  await expect(page.locator('#intro')).toBeHidden();
});
test('Text version on the landing card opens the text page, once the 3D view has loaded too', async ({ page }) => {
  await open(page);
  await expect(page.locator('#intro .actions a')).toHaveText(['Start the walk →', 'Text version', 'Résumé ↗']);
  await page.click('#intro >> text=Text version');
  await expect(page).toHaveURL(/portfolio\.html$/);
  await expect(page.locator('.hero h1')).toHaveText('Eric Chiu');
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

// ten seconds on the first screen: what he works on, and three chips with their figures, each one press from its card
test('the first screen names what he works on and three chips, clear of the bar above and the flow below', async ({ page }) => {
  await open(page);
  await expect(page.locator('#intro .keys li')).toHaveText(['AI accelerators', 'RTL', 'Verification', 'Physical design', '2 ASIC tape-outs']);
  const rows = page.locator('#intro .feat a');
  await expect(rows.locator('b')).toHaveText(['EEG / BCI biochip', 'Sparse GCN accelerator', 'Dual-core attention accelerator']);
  await expect(rows.nth(0)).toContainText('TSMC 90 nm silicon · 4.15 mW · 95.83% accuracy · IEEE BioCAS 2026');
  const intro = await page.locator('#intro').evaluate(e => { const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right, sw: e.scrollWidth, cw: e.clientWidth }; });
  const nav = await page.locator('nav.top').evaluate(e => e.getBoundingClientRect().bottom);
  const flow = await page.locator('#stepper').evaluate(e => e.getBoundingClientRect().top);
  expect(intro.t).toBeGreaterThanOrEqual(nav); expect(intro.b).toBeLessThanOrEqual(flow);
  expect(intro.l).toBeGreaterThanOrEqual(0); expect(intro.r).toBeLessThanOrEqual(page.viewportSize().width);
  expect(intro.sw).toBeLessThanOrEqual(intro.cw);                       // nothing to scroll sideways
  // each row is big enough to press with a thumb
  for (const h of await rows.evaluateAll(els => els.map(e => e.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(40);
});
test('a featured chip on the first screen opens its card', async ({ page }) => {
  await open(page); await page.click('#intro .feat a[data-id="gcn"]');
  await expect(page.locator('#card h2')).toHaveText('Sparse GCN accelerator');
  await expect(page.locator('#intro')).toBeHidden();
  expect(new URL(page.url()).hash).toBe('#p=gcn');
});
test('a featured chip on the first screen is a link to its card before the 3D view has loaded', async ({ page }) => {
  await page.route('**/src/main.js', r => r.abort());
  await page.goto('/');
  await page.click('#intro .feat a[data-id="bci"]');
  expect(new URL(page.url()).hash).toBe('#p=bci');
});

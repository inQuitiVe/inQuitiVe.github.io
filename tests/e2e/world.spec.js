import { test, expect } from '@playwright/test';
import { open, expectLabelsInViewport, shot, BASE } from './helpers.js';
import { STATIONS } from '../../site/data.js';

test('loads with no console errors and no third-party requests', async ({ page }) => {
  const errors = [], foreign = [];
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', e => errors.push(String(e)));
  page.on('request', r => !r.url().startsWith(BASE) && !r.url().startsWith('data:') && foreign.push(r.url()));
  await open(page);
  expect(errors).toEqual([]);
  expect(foreign).toEqual([]);
});

test('overview frames all eight station labels', async ({ page }) => {
  await open(page);
  await expectLabelsInViewport(page, 8);
  await shot(page, 'world-overview');
});

test('overview still frames every label after a resize', async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 900, height: 1100 });
  // the resize event arrives with the next rendered frame, which can be slow under SwiftShader
  await page.waitForFunction(() => document.querySelector('#app canvas').clientWidth === 900);
  await page.waitForTimeout(300);
  await expectLabelsInViewport(page, 8);
  const c = await page.locator('canvas').first().boundingBox();
  expect(c.width).toBe(900);
});

test('beside the walker only the station at hand keeps its full sign', async ({ page }) => {
  await open(page, '#arch');
  const far = id => page.locator(`.lbl[data-stage="${id}"]`).evaluate(el => el.hasAttribute('data-far'));
  // Sign-off's building backs onto the first road right behind Architecture: its sign must not compete
  await expect.poll(() => far('arch')).toBe(false);
  expect(await far('signoff')).toBe(true);
  expect(await far('tapeout')).toBe(true);
  await expect(page.locator('.lbl[data-stage="signoff"] .s')).toBeHidden();
  await expect(page.locator('.lbl[data-stage="signoff"] .n')).toBeVisible();   // still named, still a way there
  const size = id => page.locator(`.lbl[data-stage="${id}"]`).evaluate(el => el.getBoundingClientRect().height);
  expect(await size('signoff')).toBeLessThan(await size('arch'));
  // at the next station the roles swap
  await page.evaluate(() => __chipflow.travelTo('signoff'));
  await expect.poll(() => far('signoff')).toBe(false);
  expect(await far('arch')).toBe(true);
});

test('in the overview the second row hangs its signs under its own road', async ({ page }) => {
  await open(page); await page.click('nav.top >> text=Overview'); // puts the landing card away
  const box = id => page.locator(`.lbl[data-stage="${id}"]`).evaluate(el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
  const ring = id => page.evaluate(([x, z]) => __chipflow.toScreen(x, 0, z), STATIONS.find(s => s.id === id).pos);
  for (const id of ['syn', 'pnr', 'signoff']) expect((await box(id)).top, id).toBeGreaterThan((await ring(id)).y);   // below its ring
  for (const id of ['arch', 'rtl', 'verif']) expect((await box(id)).bottom, id).toBeLessThan((await ring(id)).y);   // above its road, as before
  // so nothing of the second row sits on the first road any more
  expect((await box('signoff')).top).toBeGreaterThan((await ring('arch')).y + 40);
  await expectLabelsInViewport(page, 8);
  // beside the walker the sign is back over the building
  await page.evaluate(() => __chipflow.travelTo('signoff'));
  await expect.poll(async () => (await box('signoff')).bottom - (await ring('signoff')).y).toBeLessThan(0);
});

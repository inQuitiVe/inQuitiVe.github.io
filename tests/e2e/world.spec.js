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

test('overview frames all ten labels: seven stages and three branches', async ({ page }) => {
  await open(page);
  await expectLabelsInViewport(page, 10);
  await shot(page, 'world-overview');
});

test('overview still frames every label after a resize', async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 900, height: 1100 });
  // the resize event arrives with the next rendered frame and the new framing a frame or two later; frames can be
  // slow under SwiftShader, so wait for the framing itself rather than for a fixed time
  await page.waitForFunction(() => document.querySelector('#app canvas').clientWidth === 900);
  await expect(() => expectLabelsInViewport(page, 10)).toPass({ timeout: 15000 });
  const c = await page.locator('canvas').first().boundingBox();
  expect(c.width).toBe(900);
});

test('beside the walker only the station at hand keeps its full sign', async ({ page }) => {
  await open(page, '#arch');
  const far = id => page.locator(`.lbl[data-stage="${id}"]`).evaluate(el => el.hasAttribute('data-far'));
  // Place & Route's building backs onto the first road right behind Architecture: its sign must not compete
  await expect.poll(() => far('arch')).toBe(false);
  expect(await far('pnr')).toBe(true);
  expect(await far('tapeout')).toBe(true);
  await expect(page.locator('.lbl[data-stage="pnr"] .s')).toBeHidden();
  await expect(page.locator('.lbl[data-stage="pnr"] .n')).toBeVisible();   // still named, still a way there
  const size = id => page.locator(`.lbl[data-stage="${id}"]`).evaluate(el => el.getBoundingClientRect().height);
  expect(await size('pnr')).toBeLessThan(await size('arch'));
  // at the next station the roles swap
  await page.evaluate(() => __chipflow.travelTo('pnr'));
  await expect.poll(() => far('pnr')).toBe(false);
  expect(await far('arch')).toBe(true);
});

test('in the overview the second row hangs its signs under its own road', async ({ page }) => {
  await open(page); await page.click('nav.top >> text=Overview'); // puts the landing card away
  const box = id => page.locator(`.lbl[data-stage="${id}"]`).evaluate(el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
  const ring = id => page.evaluate(([x, z]) => __chipflow.toScreen(x, 0, z), STATIONS.find(s => s.id === id).pos);
  for (const id of ['syn', 'pnr']) expect((await box(id)).top, id).toBeGreaterThan((await ring(id)).y);   // below its ring
  for (const id of ['arch', 'rtl', 'verif', 'signoff', 'tapeout']) expect((await box(id)).bottom, id).toBeLessThan((await ring(id)).y);   // above its road
  // so nothing of the second row sits on the first road any more
  expect((await box('pnr')).top).toBeGreaterThan((await ring('arch')).y + 40);
  await expectLabelsInViewport(page, 10);
  // beside the walker the sign is back over the building
  await page.evaluate(() => __chipflow.travelTo('pnr'));
  await expect.poll(async () => (await box('pnr')).bottom - (await ring('pnr')).y).toBeLessThan(0);
});

test('the flow runs in rows of three, two and two', async ({ page }) => {
  await open(page); await page.click('nav.top >> text=Overview');
  const y = {};
  for (const s of STATIONS) y[s.id] = (await page.evaluate(([x, z]) => __chipflow.toScreen(x, 0, z), s.pos)).y;
  const row = ids => ids.map(id => Math.round(y[id]));
  for (const ids of [['arch', 'rtl', 'verif'], ['syn', 'pnr'], ['signoff', 'tapeout']]) expect(Math.max(...row(ids)) - Math.min(...row(ids)), ids.join()).toBeLessThanOrEqual(2);
  expect(y.syn - y.verif).toBeGreaterThan(60); expect(y.signoff - y.pnr).toBeGreaterThan(60);
});

test('in the overview each branch is a small tag, and no two signs overlap', async ({ page }) => {
  await open(page); await page.click('nav.top >> text=Overview');
  for (const id of ['auto', 'bist', 'fpga']) {
    await expect(page.locator(`.lbl[data-stage="${id}"] .k`)).toBeVisible();
    await expect(page.locator(`.lbl[data-stage="${id}"] .n`)).toBeHidden();
  }
  const boxes = await page.locator('.lbl[data-stage]').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { id: e.dataset.stage, l: r.left, t: r.top, r: r.right, b: r.bottom }; }));
  for (const a of boxes) for (const b of boxes) if (a.id < b.id) expect(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t, `${a.id} overlaps ${b.id}`).toBe(true);
  // beside the walker a branch gets its full sign back
  await page.evaluate(() => __chipflow.travelTo('bist'));
  await expect(page.locator('.lbl[data-stage="bist"] .n')).toBeVisible();
});

test('each branch can be walked to: its card says which stage it leaves and what was built there', async ({ page }) => {
  await open(page, '#auto');
  await expect(page.locator('#card h2')).toHaveText('Automation tools');
  await expect(page.locator('#card .kick')).toContainText('BRANCH OFF 01');
  await expect(page.locator('#card [data-tool] .nm')).toHaveText(['Memory-selection tool', 'Architecture design-space exploration & visualizer']);
  await page.click('[data-step="bist"]');
  await expect(page.locator('#card h2')).toHaveText('Built-in self-test', { timeout: 20000 });
  await expect(page.locator('#card .kick')).toContainText('BRANCH OFF 02');
  await expect(page.locator('#card [data-tool] .nm')).toHaveText(['BIST generator']);
  expect((await page.evaluate(() => __chipflow.state())).stageId).toBe('bist');
  await expect(page.locator('#card .pn button')).toHaveText(['← 02 RTL / HLS', '03 Verification →']);
});

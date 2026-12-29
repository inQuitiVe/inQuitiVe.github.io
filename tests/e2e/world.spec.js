import { test, expect } from '@playwright/test';
import { open, expectLabelsInViewport, shot, pixels, BASE } from './helpers.js';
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

test('overview frames all eleven labels: the start, seven stages and three branches', async ({ page }) => {
  await open(page);
  await expectLabelsInViewport(page, 11);
  await shot(page, 'world-overview');
});

test('overview still frames every label after a resize', async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 900, height: 1100 });
  // the resize event arrives with the next rendered frame and the new framing a frame or two later; frames can be
  // slow under SwiftShader, so wait for the framing itself rather than for a fixed time
  await page.waitForFunction(() => document.querySelector('#app canvas').clientWidth === 900);
  await expect(() => expectLabelsInViewport(page, 11)).toPass({ timeout: 15000 });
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

test('in the overview every stage sign stands over its own building, clear of the road behind it', async ({ page }) => {
  await open(page); await page.click('nav.top >> text=Overview'); // puts the landing card away
  const box = id => page.locator(`.lbl[data-stage="${id}"]`).evaluate(el => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; });
  const y = (x, z) => page.evaluate(([x, z]) => __chipflow.toScreen(x, 0, z).y, [x, z]);
  const pos = id => STATIONS.find(s => s.id === id).pos;
  for (const s of STATIONS) expect((await box(s.id)).bottom, s.id).toBeLessThan(await y(...s.pos));   // on its building's side of its road
  // the second row's signs keep off the first road and its lanes, the third row's off the second road
  const LANES = 5.4, ROAD = 1.6;
  for (const id of ['verif', 'syn']) expect((await box(id)).top, id).toBeGreaterThan(await y(pos(id)[0], pos('arch')[1] + LANES));
  for (const id of ['pnr', 'signoff', 'tapeout']) expect((await box(id)).top, id).toBeGreaterThan(await y(pos(id)[0], pos('syn')[1] + ROAD));
  await expectLabelsInViewport(page, 11);
});

test('the flow runs in rows of two, two and three', async ({ page }) => {
  await open(page); await page.click('nav.top >> text=Overview');
  const y = {};
  for (const s of STATIONS) y[s.id] = (await page.evaluate(([x, z]) => __chipflow.toScreen(x, 0, z), s.pos)).y;
  const row = ids => ids.map(id => Math.round(y[id]));
  for (const ids of [['arch', 'rtl'], ['verif', 'syn'], ['pnr', 'signoff', 'tapeout']]) expect(Math.max(...row(ids)) - Math.min(...row(ids)), ids.join()).toBeLessThanOrEqual(2);
  expect(y.verif - y.rtl).toBeGreaterThan(60); expect(y.pnr - y.syn).toBeGreaterThan(60);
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
  // TriOpt and the CIM estimator are projects here, not entries in a list of tools
  await expect(page.locator('#card [data-tool]')).toHaveCount(0);
  await expect(page.locator('#card [data-project] .nm')).toHaveText(['TriOpt', 'CIM estimator', 'HDnn-PIM exploration flow', 'Spec-driven memory tool']);
  await expect(page.locator('#card [data-project="triopt"]')).toContainText('ARCH → AUTO');
  await expect(page.locator('#card [data-project="triopt"] .note')).toContainText('Multi-fidelity optimization');
  await expect(page.locator('#card [data-project="cim-estimator"] .note')).toContainText('four published macros at once');
  // the memory tool is a project of its own here, with the way on to its next stop
  await expect(page.locator('#card [data-project="mbist"] .nm')).toHaveText('Spec-driven memory tool');
  await expect(page.locator('#card [data-project="mbist"]')).toContainText('AUTO → RTL → BIST → VERIF');
  await expect(page.locator('#card [data-project="mbist"]')).toContainText('Follow this tool → 02 RTL / HLS');
  await page.click('[data-step="bist"]');
  await expect(page.locator('#card h2')).toHaveText('Built-in self-test', { timeout: 20000 });
  await expect(page.locator('#card .kick')).toContainText('BRANCH OFF 02');
  await expect(page.locator('#card [data-tool] .nm')).toHaveText(['TCAM BIST']);
  await expect(page.locator('#card [data-project="mbist"] .note')).toContainText('BIST and repair groups');
  expect((await page.evaluate(() => __chipflow.state())).stageId).toBe('bist');
  await expect(page.locator('#card .pn button')).toHaveText(['← 02 RTL / HLS', '03 Verification →']);
});

test('the start station opens About: from the stepper, with the way on to Architecture', async ({ page }) => {
  await open(page);
  await expect(page.locator('.lbl[data-stage="start"] .k')).toContainText('START');
  await page.click('[data-step="start"]');
  await expect(page.locator('#card h2')).toHaveText('Eric Chiu', { timeout: 20000 });
  await expect(page.locator('#card .kick')).toContainText('START');
  await expect(page.locator('#card .contact li')).toHaveCount(5);
  expect(new URL(page.url()).hash).toBe('#start');
  expect((await page.evaluate(() => __chipflow.state())).stageId).toBe('start');
  await expect(page.locator('#card .pn button')).toHaveText(['01 Architecture →']);
  await page.click('#card .pn button');
  await expect(page.locator('#card h2')).toHaveText('Architecture', { timeout: 20000 });
  await expect(page.locator('#card .pn button').first()).toHaveText('← About me');
});

test('the walker begins at the start station, and walking off it opens nothing', async ({ page }) => {
  await open(page); await page.click('nav.top >> text=Overview'); // puts the landing card away
  const s0 = await page.evaluate(() => __chipflow.state());
  expect(s0.stageId).toBe('start'); expect(s0.cardOpen).toBe(false);
  expect([s0.pos.x, s0.pos.z]).toEqual([-36, -3]);
  await page.keyboard.down('KeyD');
  await page.waitForFunction(() => __chipflow.state().stageId === null, null, { timeout: 20000 });
  await page.keyboard.up('KeyD');
  expect((await page.evaluate(() => __chipflow.state())).cardOpen).toBe(false);
  expect(new URL(page.url()).hash).toBe('');
});

test('the page colour round the loading still is the colour the board is drawn in', async ({ page }) => {
  await open(page);
  await expect(page.locator('.poster')).toBeHidden();
  const d = await pixels(page, { x: 4, y: 4, width: 6, height: 6 });
  const drawn = [0, 1, 2].map(j => { let sum = 0; for (let k = j; k < d.length; k += 4) sum += d[k]; return sum / (d.length / 4); });
  const css = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor.match(/\d+/g).map(Number));
  for (let j = 0; j < 3; j++) expect(Math.abs(drawn[j] - css[j]), `drawn ${drawn}, page ${css}`).toBeLessThanOrEqual(3);
});

test('a 3D context that is lost and given back draws the city as it was', async ({ page }) => {
  await open(page); await page.click('nav.top >> text=Overview'); // puts the landing card away
  await page.evaluate(() => __chipflow.renderer.setPixelRatio(1));
  await expect(page.locator('.poster')).toBeHidden();
  await page.waitForTimeout(600);
  // the third row from Place & Route to Sign-off: white buildings and lots with the gold road in front, and the walker is far off
  const pos = id => STATIONS.find(s => s.id === id).pos;
  const [a, b] = await page.evaluate(([p, q]) => [__chipflow.toScreen(p[0] - 4, 0, p[1] - 7), __chipflow.toScreen(q[0] + 4, 0, q[1] + 1.5)], [pos('pnr'), pos('signoff')]);
  const clip = { x: Math.round(a.x), y: Math.round(a.y), width: Math.round(b.x - a.x), height: Math.round(b.y - a.y) };
  const before = await pixels(page, clip);
  const said = []; page.on('console', m => said.push(m.text()));
  await page.evaluate(() => __chipflow.renderer.forceContextLoss());
  await expect(page.locator('#lost')).toBeVisible();
  await page.evaluate(() => __chipflow.renderer.forceContextRestore());
  await expect(page.locator('#lost')).toBeHidden();
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForTimeout(600);
  const after = await pixels(page, clip);
  expect(said.filter(t => t.includes('INVALID_OPERATION'))).toEqual([]);   // nothing of the lost context is touched again
  let sum = 0; for (let i = 0; i < before.length; i++) if (i % 4 !== 3) sum += Math.abs(before[i] - after[i]);   // colour only, not alpha
  expect(sum / (before.length * 0.75)).toBeLessThanOrEqual(2);
});

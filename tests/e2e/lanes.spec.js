import { test, expect } from '@playwright/test';
import { open, pixels } from './helpers.js';

test('ten lanes, highlight dims the rest', async ({ page }) => {
  await open(page); let l = await page.evaluate(() => __chipflow.lanes());
  expect(l.map(x => x.id)).toEqual(['bci', 'gcn', 'attn', 'demod', 'genesys', 'croc', 'viterbi', 'triopt', 'cim-estimator', 'mbist']);
  await page.evaluate(() => __chipflow.highlight('attn')); l = await page.evaluate(() => __chipflow.lanes());
  expect(l.filter(x => x.highlighted).map(x => x.id)).toEqual(['attn']);
  await page.screenshot({ path: 'test-results/lanes-attn.png' });
});

// the mean colour difference between two same-sized parts of the picture, read from a screenshot
async function difference(page, a, b) {
  const p = await pixels(page, a), q = await pixels(page, b);
  let sum = 0; for (let i = 0; i < p.length; i++) sum += Math.abs(p[i] - q[i]);
  return sum / p.length;
}

test('with nothing carried, the empty sign over the walker leaves the lanes behind it whole', async ({ page }) => {
  await open(page);
  await page.evaluate(() => __chipflow.renderer.setPixelRatio(1));
  // stand in front of the lanes between RTL and the BIST branch, where every lane runs, so the lanes run behind the place the sign floats at
  const stand = await page.evaluate(async () => {
    const { createRoad, offsetPoint } = await import('/src/lib/path.js');
    const lane = offsetPoint(createRoad().main, 66, 3.2);
    return { x: lane.x, z: lane.z + 4.1 };
  });
  await page.evaluate(p => { __chipflow.walkTo(p.x, p.z); }, stand);
  await page.waitForFunction(() => !__chipflow.state().travelling);
  const s = await page.evaluate(() => __chipflow.state());
  expect(s.artifact).toBe(null);
  expect(Math.hypot(s.pos.x - stand.x, s.pos.z - stand.z)).toBeLessThan(0.1);
  await page.waitForTimeout(400);
  // the lanes run straight across the picture here: what is behind the sign must look like the same lanes one sign's width to the left
  const { sign, w } = await page.evaluate(p => {
    const at = __chipflow.toScreen(p.x, 4.06, p.z);
    return { sign: at, w: at.x - __chipflow.toScreen(p.x - 2.4, 4.06, p.z).x };
  }, s.pos);
  const part = x => ({ x: Math.round(x - w * 0.25), y: Math.round(sign.y - w * 0.15), width: Math.round(w * 0.5), height: Math.round(w * 0.3) });
  expect(await difference(page, part(sign.x), part(sign.x - w))).toBeLessThan(8);
});

test('the thought bubble is drawn on paper white, not dimmed by the tone curve', async ({ page }) => {
  await open(page);
  await page.evaluate(() => __chipflow.renderer.setPixelRatio(1));
  await page.evaluate(() => __chipflow.travelTo('rtl'));
  await page.evaluate(() => __chipflow.showSign(true));
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => __chipflow.sign());
  const W = r.x1 - r.x0, H = r.y1 - r.y0;
  const d = await pixels(page, { x: Math.round(r.x0 + 0.3 * W), y: Math.round(r.y0 + 0.25 * H), width: Math.round(0.4 * W), height: Math.round(0.3 * H) });
  let brightest = 0; for (let k = 0; k < d.length; k += 4) brightest = Math.max(brightest, Math.min(d[k], d[k + 1], d[k + 2]));
  expect(brightest).toBeGreaterThanOrEqual(240);   // P.paper is #fbfaf7
});

// Eric, 2026-12-08: one train to a line. It runs from the line's first stop to its last, calls at each, and never turns back.
// Watches the lit line's train frame by frame: the stops it calls at, in order, and how often it stepped backwards.
const watch = page => page.evaluate(() => {
  window.__watch = ms => new Promise(done => {
    const calls = [], t0 = performance.now(); let last = -1, back = 0, train = null;
    const sample = window.__sample = () => {
      train = __chipflow.lanes().find(l => l.highlighted)?.train ?? train;
      if (train) { if (train.d < last - 1e-6) back++; last = train.d; if (train.stop && calls.at(-1) !== train.stop) calls.push(train.stop); }
    };
    const tick = () => { sample(); if (performance.now() - t0 < ms) requestAnimationFrame(tick); else done({ calls, back, train }); };
    tick();
  });
});

test('a lit line runs one train from its first stop to its last, calling at each, then starts again', async ({ page }) => {
  await open(page); await watch(page);
  await page.evaluate(() => { __chipflow.setSpeed(2); __chipflow.highlight('attn'); });
  const r = await page.evaluate(() => __watch(9000));
  expect(r.calls.slice(0, 5)).toEqual(['rtl', 'verif', 'syn', 'pnr', 'rtl']);
  expect(r.back).toBe(1);   // the only step back is the start of the next run
  expect((await page.evaluate(() => __chipflow.lanes())).filter(l => l.train).map(l => l.id)).toEqual(['attn']);
});

// Eric, 2026-12-26: the memory tool goes up the BIST branch, comes back down it and carries on to Verification
test('the memory tool\'s train goes by the BIST branch to Verification', async ({ page }) => {
  await open(page); await watch(page);
  await page.evaluate(() => { __chipflow.setSpeed(2); __chipflow.highlight('mbist'); });
  const r = await page.evaluate(() => __watch(12000));
  expect(r.calls.slice(0, 4)).toEqual(['auto', 'rtl', 'bist', 'verif']);
  expect(r.back).toBe(r.calls.filter(c => c === 'auto').length - 1);   // it steps back only where a new run begins
});

test('the project card marks the stop the train is calling at', async ({ page }) => {
  await open(page, '#p=attn');
  await page.evaluate(() => __chipflow.setSpeed(1));
  const here = page.locator('#card ol.stops li.here');
  await expect(here).toHaveAttribute('data-stage-note', 'verif', { timeout: 25000 });
  await expect(here).toHaveAttribute('data-stage-note', 'syn', { timeout: 15000 });
  await expect(here).toHaveCount(1);
});

test('following a chip, its train leaves the stop the walker stands at and waits at the next', async ({ page }) => {
  await open(page, '#verif'); await watch(page);
  // the train is also looked at as the click is handled: it stands 0.7 s at the stop it leaves (0.35 s at this speed),
  // and on the software renderer the frame after the click can take that long, so frames alone may miss it there
  await page.evaluate(() => { __chipflow.setSpeed(2); window.__r = __watch(6000); document.addEventListener('click', () => __sample(), { once: true }); });
  await page.click('#card [data-project="attn"] [data-follow]');
  const r = await page.evaluate(() => __r), s = await page.evaluate(() => __chipflow.state());
  expect(r.calls).toEqual(['verif', 'syn']); expect(r.back).toBe(0);
  expect(s.stageId).toBe('syn'); expect(r.train.stop).toBe('syn');
  expect(Math.hypot(r.train.x - s.pos.x, r.train.z - s.pos.z)).toBeLessThan(6);   // it stands in the lane beside the walker
});

// Eric, 2026-12-08: the picture over the sea lion's head is a thought bubble: a cloud, with small bubbles leading down to the head.
test('what the walker carries floats in a thought bubble: a cloud, not a rectangle', async ({ page }) => {
  await open(page, '#rtl');
  await page.evaluate(() => __chipflow.renderer.setPixelRatio(1));
  await expect.poll(() => page.evaluate(() => __chipflow.state().artifact)).toBe('rtl');
  await expect.poll(() => page.evaluate(() => !!__chipflow.sign())).toBe(true);   // it waits for the building's demonstration
  await page.evaluate(() => __chipflow.setSpeed(0));   // nothing moves between the two pictures
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => __chipflow.sign());
  const W = r.x1 - r.x0, H = r.y1 - r.y0;
  // Eric, 2026-12-09: big enough to read without zooming in — about a third of a phone's width, 250 px on a desktop
  expect(W).toBeGreaterThanOrEqual(page.viewportSize().width <= 720 ? 125 : 250);
  expect(r.y0).toBeGreaterThanOrEqual(page.viewportSize().width <= 720 ? 44 : 0);   // on a phone it stays under the nav
  const part = (fx, fy, fw, fh) => ({ x: Math.round(r.x0 + fx * W), y: Math.round(r.y0 + fy * H), width: Math.round(fw * W), height: Math.round(fh * H) });
  const parts = { topLeft: part(0, 0, 0.06, 0.07), topRight: part(0.94, 0, 0.06, 0.07), bottomLeft: part(0, 0.86, 0.3, 0.14), bottomRight: part(0.7, 0.86, 0.3, 0.14), middle: part(0.3, 0.25, 0.4, 0.3) };
  const shots = {};
  for (const [k, clip] of Object.entries(parts)) shots[k] = (await page.screenshot({ clip })).toString('base64');
  await page.evaluate(() => __chipflow.showSign(false));
  await page.waitForTimeout(300);
  const diff = {};
  for (const [k, clip] of Object.entries(parts)) diff[k] = await page.evaluate(async ([a, b]) => {
    const px = async png => { const i = new Image(); i.src = `data:image/png;base64,${png}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
    const [p, q] = [await px(a), await px(b)]; let s = 0; for (let k = 0; k < p.length; k++) s += Math.abs(p[k] - q[k]); return s / p.length;
  }, [shots[k], (await page.screenshot({ clip })).toString('base64')]);
  // with the bubble gone, its box's corners look the same: nothing was drawn there. Its middle does not.
  for (const k of ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']) expect(diff[k], k).toBeLessThan(1);
  expect(diff.middle).toBeGreaterThan(8);
});

// 2026-12-09: the bubble's pictures are lettered at one size, and the widest line of code has to fit the picture at
// that size: in the site's own font, and in whatever monospace stands in if the picture is drawn before the font is in.
test('the code in the thought bubble fits its picture, in the site\'s font and in the one that stands in for it', async ({ page }) => {
  await open(page);
  const w = await page.evaluate(async () => {
    const { RTL_LINES, FONT_MIN } = await import('./src/lib/thought.js');
    await document.fonts.load(`700 ${FONT_MIN}px "IBM Plex Mono"`);
    const g = document.createElement('canvas').getContext('2d');
    const widest = font => { g.font = font; return Math.max(...RTL_LINES.map(l => g.measureText(l).width)); };
    return { own: widest(`700 ${FONT_MIN}px "IBM Plex Mono", monospace`), standIn: widest(`700 ${FONT_MIN}px monospace`), loaded: document.fonts.check(`500 ${FONT_MIN}px "IBM Plex Mono"`) };
  });
  expect(w.loaded).toBe(true);
  // the code starts 24 units in from the picture's left edge, and the picture is 420 wide
  expect(w.own).toBeGreaterThan(200); expect(24 + w.own).toBeLessThanOrEqual(420);
  expect(24 + w.standIn).toBeLessThanOrEqual(420);
});

// Eric, 2026-12-09: on a phone the bubble sits right over the building, so the building plays its demonstration first
// and the bubble comes when that is done. 2026-12-12: on a desktop it covers the demonstration too, so it waits there as well.
test('the thought bubble waits for the building to finish its demonstration', async ({ page }) => {
  await open(page);
  // At 3× a frame is at most 3 s of the site's clock (it never counts more than 1 s of real time), which is less than
  // the 3.2 s demonstration: however slow the machine, the demonstration cannot end in the frame it begins in.
  await page.evaluate(() => __chipflow.setSpeed(3));
  // arrive, and stop the clock before the next frame: the demonstration has begun and cannot go on
  const atArrival = await page.evaluate(async () => { await __chipflow.travelTo('syn'); __chipflow.setSpeed(0); return !!__chipflow.sign(); });
  expect(atArrival).toBe(false);
  await page.waitForTimeout(400);   // it is the demonstration that is waited for, not a length of time
  expect(await page.evaluate(() => !!__chipflow.sign())).toBe(false);
  await page.evaluate(() => __chipflow.setSpeed(8));
  await expect.poll(() => page.evaluate(() => !!__chipflow.sign())).toBe(true);
  expect(await page.evaluate(() => __chipflow.state().artifact)).toBe('syn');
});

test('setting off before the demonstration is over brings the thought bubble straight back', async ({ page }) => {
  await open(page);
  const shown = await page.evaluate(async () => {
    await __chipflow.travelTo('syn'); __chipflow.setSpeed(0);
    __chipflow.travelTo('pnr');   // the clock is stopped: the demonstration never ends, the walker has only just set off
    return !!__chipflow.sign();
  });
  expect(shown).toBe(true);
});

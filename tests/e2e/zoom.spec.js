import { test, expect } from '@playwright/test';
import { open, expectLabelsInViewport } from './helpers.js';
import { STATIONS } from '../../site/data.js';

const state = page => page.evaluate(() => __chipflow.state());
const zoom = async page => (await state(page)).zoom;
const mobile = () => test.info().project.name === 'mobile';
const toScreen = (page, [x, z]) => page.evaluate(([x, z]) => __chipflow.toScreen(x, 0, z), [x, z]);
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// pixels between two ground points either side of the walker: the scale of the picture around them
const scaleAtWalker = page => page.evaluate(() => {
  const { pos } = __chipflow.state(), a = __chipflow.toScreen(pos.x - 2, 0, pos.z), b = __chipflow.toScreen(pos.x + 2, 0, pos.z);
  return Math.hypot(a.x - b.x, a.y - b.y);
});
// a clear spot of the 3D view: left of the landing card and the stage card on desktop, above them on phones (there
// the landing card, with its keywords and featured chips, starts 134 px down, and the nav ends at 49)
const spot = page => (page.viewportSize().width > 720 ? { x: 300, y: 300 } : { x: 187, y: 90 });
async function wheel(page, dy, times = 1, at = spot(page)) {
  await page.mouse.move(at.x, at.y);
  for (let i = 0; i < times; i++) await page.mouse.wheel(0, dy);
}
// lets the 3D view draw n more frames
const frames = (page, n) => page.evaluate(n => new Promise(done => { const step = () => (n-- > 0 ? requestAnimationFrame(step) : done()); step(); }), n);
// waits until the camera has stopped easing: nothing moves on screen from one frame to a few frames later
async function settled(page) {
  const sample = () => page.evaluate(() => [__chipflow.toScreen(-30, 0, -25), __chipflow.toScreen(25, 0, 20)]);
  await expect(async () => {
    const a = await sample(); await frames(page, 3); const b = await sample();
    expect(gap(a[0], b[0]) + gap(a[1], b[1])).toBeLessThan(0.2);
  }).toPass({ timeout: 20000 });
}
// two fingers on the 3D view, `from` px apart, moved until they are `to` px apart, then lifted; `tap` adds the click
// a browser may report as the fingers lift
const pinch = (page, from, to, tap = false) => page.evaluate(([from, to, tap]) => {
  const el = document.querySelector('#app canvas'), cx = innerWidth / 2, y = 200;
  const ev = (type, id, x) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 11, clientX: x, clientY: y, bubbles: true, cancelable: true }));
  ev('pointerdown', 11, cx - from / 2); ev('pointerdown', 12, cx + from / 2);
  for (let i = 1; i <= 5; i++) { const d = from + (to - from) * i / 5; ev('pointermove', 11, cx - d / 2); ev('pointermove', 12, cx + d / 2); }
  ev('pointerup', 11, cx - to / 2); ev('pointerup', 12, cx + to / 2);
  if (tap) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: innerWidth / 2, clientY: innerHeight / 2 }));
}, [from, to, tap]);
const tapCentre = page => page.evaluate(() => document.querySelector('#app canvas')
  .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: innerWidth / 2, clientY: innerHeight / 2 })));

test('the wheel zooms the follow view and the level is kept at the next station', async ({ page }) => {
  test.skip(mobile(), 'a mouse wheel');
  await open(page, '#syn'); await settled(page);
  expect(await zoom(page)).toBe(1);
  const before = await scaleAtWalker(page);
  await wheel(page, -600);
  await expect.poll(() => zoom(page)).toBeGreaterThan(1.2);
  const z = await zoom(page);
  await settled(page);
  expect(await scaleAtWalker(page)).toBeGreaterThan(before * 1.2);
  await page.click('[data-step="pnr"]');
  await expect(page.locator('#card h2')).toHaveText('Place & Route', { timeout: 30000 }); // after the walk there
  expect(await zoom(page)).toBe(z);
  await settled(page);
  expect(await scaleAtWalker(page)).toBeGreaterThan(before * 1.2);
});

test('zoom is clamped', async ({ page }) => {
  test.slow(); // two page loads and sixty wheel steps: 40 to 50 s on a software renderer, past the limit on a busy machine
  // follow view: 0.35x (far enough out to click a spot rows away) to 2.6x
  await open(page, '#syn');
  await wheel(page, -600, 10); await expect.poll(() => zoom(page)).toBeCloseTo(2.6, 5);
  await wheel(page, 600, 20); await expect.poll(() => zoom(page)).toBeCloseTo(0.35, 5);
  // overview: never further out than the fitted framing, up to 3.5x
  await open(page);
  await wheel(page, 600, 3); await frames(page, 2); expect(await zoom(page)).toBe(1);
  await wheel(page, -600, 10); await expect.poll(() => zoom(page)).toBeCloseTo(3.5, 5);
  await wheel(page, 600, 20); await expect.poll(() => zoom(page)).toBe(1);
  await settled(page); await expectLabelsInViewport(page, 11);
});

test('a trackpad pinch (a wheel with ctrl) zooms, and the browser is not left to zoom the page', async ({ page }) => {
  test.skip(mobile(), 'a trackpad');
  await open(page, '#syn');
  await page.keyboard.down('Control'); await wheel(page, -20); await page.keyboard.up('Control');
  await expect.poll(() => zoom(page)).toBeCloseTo(Math.exp(20 * 0.012), 3);
  expect(await page.evaluate(() => document.querySelector('#app canvas')
    .dispatchEvent(new WheelEvent('wheel', { deltaY: -50, bubbles: true, cancelable: true })))).toBe(false); // false: default prevented
});

test('the wheel over the card scrolls the card, not the view', async ({ page }) => {
  await open(page, '#projects');
  await page.locator('#card').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished))); // slid in: it is where it will stay
  const box = await page.locator('#card').boundingBox();
  await wheel(page, 300, 2, { x: box.x + box.width / 2, y: box.y + Math.min(box.height / 2, 200) });
  await expect.poll(() => page.evaluate(() => document.getElementById('card').scrollTop)).toBeGreaterThan(0);
  expect(await zoom(page)).toBe(1);
  await wheel(page, -600); await expect.poll(() => zoom(page)).toBeGreaterThan(1);
});

test('overview zoom goes towards the pointer and Overview resets it', async ({ page }) => {
  await open(page); await page.click('nav.top >> text=Overview'); // puts the landing card away
  await settled(page);
  const G = STATIONS.find(s => s.id === 'signoff').pos, near = [G[0] + 10, G[1]];
  const p = await toScreen(page, G), span = gap(p, await toScreen(page, near));
  expect(await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y).closest('#app'), p)).toBe(true);
  await wheel(page, -600, 3, p);
  await expect.poll(() => zoom(page)).toBeGreaterThan(2);
  await settled(page);
  const q = await toScreen(page, G);
  expect(gap(p, q)).toBeLessThan(3);                                        // the ground under the pointer stayed there
  expect(gap(q, await toScreen(page, near))).toBeGreaterThan(span * 1.8);   // and its surroundings spread out
  await page.click('nav.top >> text=Overview');
  expect(await zoom(page)).toBe(1);
  await settled(page); await expectLabelsInViewport(page, 11);
});

test('a two-finger pinch zooms', async ({ page }) => {
  test.skip(!mobile(), 'touch');
  await open(page);
  expect(await zoom(page)).toBe(1);
  await pinch(page, 80, 160); expect(await zoom(page)).toBeCloseTo(2, 3);
  await pinch(page, 160, 120); expect(await zoom(page)).toBeCloseTo(1.5, 3);
  // the follow view too
  await open(page, '#syn');
  const before = await scaleAtWalker(page);
  await pinch(page, 80, 160); expect(await zoom(page)).toBeCloseTo(2, 3);
  await settled(page);
  expect(await scaleAtWalker(page)).toBeGreaterThan(before * 1.5);
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('app')).touchAction)).toBe('none');
});

test('a pinch does not start a walk', async ({ page }) => {
  test.skip(!mobile(), 'touch');
  await open(page);
  const before = await state(page);
  await pinch(page, 80, 160, true);
  const after = await state(page);
  expect(after.travelling).toBe(false); expect(after.pos).toEqual(before.pos);
  expect(after.zoom).toBeGreaterThan(1);
  // the same tap later on is an ordinary click-to-walk
  await page.waitForTimeout(500); await page.evaluate(() => __chipflow.setSpeed(1)); await tapCentre(page);
  expect((await state(page)).travelling).toBe(true);
});

test('no zoom during the finale', async ({ page }) => {
  await open(page);
  expect(await zoom(page)).toBe(1);
  await page.evaluate(() => __chipflow.travelTo('tapeout'));
  await expect.poll(async () => (await state(page)).view, { timeout: 20000 }).toBe('finale-done');
  const sample = () => page.evaluate(() => [__chipflow.toScreen(0, 0, 0), __chipflow.toScreen(20, 0, 10)]);
  const before = await sample();
  await wheel(page, -600, 3); await frames(page, 4);
  expect(await zoom(page)).toBe(1);
  expect(await sample()).toEqual(before);
  // and nothing was saved up for when the camera is handed back
  await page.evaluate(() => __chipflow.travelTo('pnr'));
  expect(await zoom(page)).toBe(1);
});

// Eric, 2026-12-15: the loading picture stays on screen a moment after the 3D view is ready, to fade out; it must not
// take the wheel, a drag or a click meant for the view in that moment. The view's fade-in ends 0.1 s before the picture
// is hidden, and from then the view no longer paints over it
test('once the view has faded in, the loading picture no longer takes the pointer', async ({ page }) => {
  const at = spot(page);
  await page.addInitScript(({ x, y }) => {
    window.__underAfterFade = new Promise(done => new MutationObserver((_, o) => {
      if (!document.querySelector('.ready')) return;
      o.disconnect();
      requestAnimationFrame(() => Promise.all(document.getElementById('app').getAnimations().map(a => a.finished))
        .then(() => done(document.elementFromPoint(x, y)?.className)));
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ['class'] }));
  }, at);
  await open(page);
  expect(await page.evaluate(() => window.__underAfterFade)).not.toBe('poster');
});

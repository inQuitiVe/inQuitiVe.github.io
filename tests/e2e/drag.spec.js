import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

const state = page => page.evaluate(() => __chipflow.state());
const mobile = () => test.info().project.name === 'mobile';
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const toScreen = (page, x, z) => page.evaluate(([x, z]) => __chipflow.toScreen(x, 0, z), [x, z]);
const walkerOnScreen = page => page.evaluate(() => { const { pos } = __chipflow.state(); return __chipflow.toScreen(pos.x, 0, pos.z); });
const frames = (page, n) => page.evaluate(n => new Promise(done => { const step = () => (n-- > 0 ? requestAnimationFrame(step) : done()); step(); }), n);
// waits until the camera has stopped easing
async function settled(page) {
  const sample = () => page.evaluate(() => [__chipflow.toScreen(-30, 0, -25), __chipflow.toScreen(25, 0, 20)]);
  await expect(async () => {
    const a = await sample(); await frames(page, 3); const b = await sample();
    expect(gap(a[0], b[0]) + gap(a[1], b[1])).toBeLessThan(0.2);
  }).toPass({ timeout: 20000 });
}
// a clear spot of the 3D view: left of the card on desktop, above the drawer on phones
const spot = page => (page.viewportSize().width > 720 ? { x: 420, y: 420 } : { x: 187, y: 240 });
// a press at `from` moved to `to` and let go: the mouse on desktop, one finger on phones (with the click a browser
// reports as a mouse button or a finger lifts)
async function drag(page, from, to) {
  if (!mobile()) {
    await page.mouse.move(from.x, from.y); await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 }); await page.mouse.up();
    return;
  }
  await page.evaluate(([from, to]) => {
    const el = document.querySelector('#app canvas');
    const ev = (type, x, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: 21, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    ev('pointerdown', from.x, from.y);
    for (let i = 1; i <= 6; i++) ev('pointermove', from.x + (to.x - from.x) * i / 6, from.y + (to.y - from.y) * i / 6);
    ev('pointerup', to.x, to.y);
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: to.x, clientY: to.y }));
  }, [from, to]);
}
const by = (p, dx, dy) => ({ x: p.x + dx, y: p.y + dy });
// where the ground pressed on at `from` ends up on screen: at `to`, less the few pixels before the press counted as a drag
const landing = (from, to) => { const k = (mobile() ? 10 : 4) / gap(from, to); return { x: to.x - (to.x - from.x) * k, y: to.y - (to.y - from.y) * k }; };
const recentre = page => page.locator('#recentre');

test('a drag slides the follow view under the finger and the walker stays put', async ({ page }) => {
  await open(page, '#syn'); await settled(page);
  const before = await state(page), w0 = await walkerOnScreen(page);
  expect(before.detached).toBe(false);
  await expect(recentre(page)).toBeHidden();
  // pressed on the ground the walker stands on, so that where they end up on screen is where the finger went
  const to = by(w0, -90, -50);
  await drag(page, w0, to);
  await frames(page, 3);
  const after = await state(page), w1 = await walkerOnScreen(page);
  expect(after.pos).toEqual(before.pos);          // a drag is not a click-to-walk
  expect(after.travelling).toBe(false);
  expect(after.stageId).toBe('syn');
  expect(after.detached).toBe(true);
  expect(gap(w1, landing(w0, to))).toBeLessThan(3); // the ground went with the finger
  await settled(page);
  expect(gap(await walkerOnScreen(page), w1)).toBeLessThan(2); // and it stays where it was left
  await expect(recentre(page)).toBeVisible();
});

test('the button brings the view back to the walker', async ({ page }) => {
  await open(page, '#syn'); await settled(page);
  const w0 = await walkerOnScreen(page), from = spot(page);
  await drag(page, from, by(from, -90, -50));
  await expect(recentre(page)).toBeVisible();
  await recentre(page).click();
  expect((await state(page)).detached).toBe(false);
  await expect(recentre(page)).toBeHidden();
  await settled(page);
  expect(gap(await walkerOnScreen(page), w0)).toBeLessThan(3);
  expect((await state(page)).stageId).toBe('syn'); // the click was the button's alone
});

test('the camera goes back to the walker when they set off', async ({ page }) => {
  await open(page, '#syn'); await settled(page);
  const w0 = await walkerOnScreen(page), from = spot(page);
  await drag(page, from, by(from, -90, -50));
  expect((await state(page)).detached).toBe(true);
  await page.click('[data-step="verif"]');
  expect((await state(page)).detached).toBe(false); // at once, not on arrival
  await expect.poll(async () => (await state(page)).stageId, { timeout: 30000 }).toBe('verif');
  await expect(page.locator('#card')).toBeVisible(); // the card is open again, so the picture sits where it did
  expect((await state(page)).detached).toBe(false);
  await expect(recentre(page)).toBeHidden();
  await settled(page);
  expect(gap(await walkerOnScreen(page), w0)).toBeLessThan(4); // framed as at any station
});

test('a press that barely moves is still a click-to-walk', async ({ page }) => {
  test.skip(mobile(), 'the mouse: taps are covered with the pinch');
  await open(page, '#syn'); await settled(page);
  await page.evaluate(() => __chipflow.setSpeed(1));
  const at = { x: 300, y: 560 }; // open ground south-west of the walker
  await page.mouse.move(at.x, at.y); await page.mouse.down();
  await page.mouse.move(at.x + 2, at.y + 1); await page.mouse.up();
  const s = await state(page);
  expect(s.travelling).toBe(true); expect(s.detached).toBe(false);
});

test('the overview slides once it is zoomed in, and never off the die', async ({ page }) => {
  await open(page); await page.click('nav.top >> text=Overview'); await settled(page);
  const centre = () => toScreen(page, 0, 0.75);
  const from = spot(page), c0 = await centre(), p0 = (await state(page)).pos;
  // everything fits at 1x: there is nowhere to slide to
  await drag(page, from, by(from, -80, 0)); await frames(page, 3);
  expect(gap(await centre(), c0)).toBeLessThan(1);
  expect((await state(page)).detached).toBe(false);
  // zoomed in, the picture follows the finger
  await page.mouse.move(c0.x, c0.y);
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -600);
  await expect.poll(async () => (await state(page)).zoom).toBeGreaterThan(2);
  await settled(page);
  const c1 = await centre();
  await drag(page, c1, by(c1, -80, 30)); await frames(page, 3); // pressed on the middle of the die
  expect(gap(await centre(), landing(c1, by(c1, -80, 30)))).toBeLessThan(3);
  expect((await state(page)).pos).toEqual(p0);
  expect((await state(page)).travelling).toBe(false);
  await expect(recentre(page)).toBeHidden(); // Overview is what resets this view
  // dragged as far as it goes, the east edge of the die is still on screen
  for (let i = 0; i < 12; i++) await drag(page, by(from, 100, 0), by(from, -160, 0));
  await settled(page);
  const edge = await toScreen(page, 40, 0.75);
  expect(edge.x).toBeGreaterThan(page.viewportSize().width / 2 - 2);
  await page.click('nav.top >> text=Overview');
  expect((await state(page)).zoom).toBe(1);
});

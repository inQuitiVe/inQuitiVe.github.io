import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

// The small reactions: a kicked cart, a startled gull, a swaying lamp post, a yawn and a nap (src/lib/play.js).
const state = page => page.evaluate(() => __chipflow.state());
const play = page => page.evaluate(() => __chipflow.play());
const speed = (page, k) => page.evaluate(k => __chipflow.setSpeed(k), k);
// where a point of the world is drawn, and whether a click there reaches the 3D view
const onScreen = (page, x, y, z) => page.evaluate(([x, y, z]) => {
  const p = __chipflow.toScreen(x, y, z), el = document.elementFromPoint(p.x, p.y);
  return { ...p, open: el?.tagName === 'CANVAS' };
}, [x, y, z]);

test('a click on the sea lion sends its gull up for one circle, and changes nothing else', async ({ page }) => {
  await open(page, '#rtl');
  await speed(page, 1);
  const before = await state(page);
  const at = await onScreen(page, before.pos.x, 1.2, before.pos.z);
  expect(at.open, 'the sea lion is in the clear').toBe(true);
  await page.mouse.click(at.x, at.y);
  expect((await play(page)).flying).toBe(true);
  expect(await page.evaluate(() => __chipflow.startle()), 'a gull in the air is not startled again').toBe(false);
  await speed(page, 8);
  await expect.poll(() => play(page).then(p => p.flying)).toBe(false);
  const after = await state(page);
  expect(after.pos).toEqual(before.pos);     // it did not walk to where the click fell
  expect(after.stageId).toBe('rtl'); expect(after.cardOpen).toBe(true); expect(page.url()).toContain('#rtl');
});

test('a click on a cart stops it, walks the sea lion over to kick it, and the cart gets up and drives on', async ({ page }) => {
  await open(page, '#x');    // an address that names nothing: the whole die, with no landing card over it
  await speed(page, 0);      // nothing moves while the cart is found and clicked
  const from = (await state(page)).pos;
  const carts = (await play(page)).carts.map((c, i) => ({ ...c, i, far: Math.hypot(c.x - from.x, c.z - from.z) })).filter(c => c.free).sort((a, b) => a.far - b.far);
  let cart = null, at = null;
  for (const c of carts) { at = await onScreen(page, c.x, 0.35, c.z); if (at.open) { cart = c; break; } }
  expect(cart, 'a cart is in the clear').not.toBeNull();
  await page.mouse.click(at.x, at.y);
  expect((await play(page)).carts[cart.i].held).toBe(true);
  expect((await state(page)).travelling).toBe(true);
  await speed(page, 8);
  await expect.poll(() => play(page).then(p => p.carts[cart.i].kicked), { intervals: [50] }).toBe(true);
  await speed(page, 0);
  // the walk ended at the kick, beside the cart, and a cart that is down is not kicked or clicked again
  const s = await state(page);
  expect(s.travelling).toBe(false);
  expect(Math.hypot(s.pos.x - cart.x, s.pos.z - cart.z)).toBeLessThan(2.2);
  expect(await page.evaluate(i => __chipflow.kickCart(i), cart.i)).toBe(false);
  expect((await play(page)).carts[cart.i].free).toBe(false);
  await speed(page, 8);
  await expect.poll(() => play(page).then(p => p.carts[cart.i].kicked)).toBe(false);
  await expect.poll(() => play(page).then(p => Math.hypot(p.carts[cart.i].x - cart.x, p.carts[cart.i].z - cart.z))).toBeGreaterThan(1);   // on its way again
});

test('a cart knocked over on the way does not end the walk', async ({ page }) => {
  await open(page, '#rtl');
  const trip = page.evaluate(() => __chipflow.travelTo('tapeout'));
  const i = (await play(page)).carts.findIndex(c => c.free);
  expect(await page.evaluate(i => __chipflow.kickCart(i), i)).toBe(true);
  await trip;
  const s = await state(page);
  expect(s.stageId).toBe('tapeout'); expect(s.travelling).toBe(false);
});

test('a sea lion standing on the road lets the carts pass', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, '#rtl');
  // watched frame by frame until a cart has come by within kicking distance
  const seen = await page.evaluate(() => new Promise(done => {
    const me = __chipflow.state().pos, t0 = performance.now(); let nearest = Infinity, kicked = false;
    (function look() {
      for (const c of __chipflow.play().carts) { nearest = Math.min(nearest, Math.hypot(c.x - me.x, c.z - me.z)); kicked ||= c.kicked; }
      if (nearest < 1.04 || performance.now() - t0 > 60_000) setTimeout(() => done({ nearest, kicked: kicked || __chipflow.play().carts.some(c => c.kicked) }), 300);
      else requestAnimationFrame(look);
    })();
  }));
  expect(seen.nearest).toBeLessThan(1.04);
  expect(seen.kicked).toBe(false);
});

test('walking into a lamp post sets it swaying, and it comes to rest', async ({ page }) => {
  await open(page, '#rtl');
  const from = (await state(page)).pos;
  const lamps = (await play(page)).lamps.map((l, i) => ({ ...l, i, far: Math.hypot(l.x - from.x, l.z - from.z) })).sort((a, b) => a.far - b.far);
  const lamp = lamps[0], k = 1 + 2 / lamp.far;   // to a spot two units past the post
  expect(lamp.swaying).toBe(false);
  await speed(page, 2);
  const walk = page.evaluate(([x, z]) => __chipflow.walkTo(x, z), [from.x + (lamp.x - from.x) * k, from.z + (lamp.z - from.z) * k]);
  await expect.poll(() => play(page).then(p => p.lamps[lamp.i].swaying), { intervals: [50] }).toBe(true);
  await walk;
  expect(Math.hypot((await state(page)).pos.x - lamp.x, (await state(page)).pos.z - lamp.z)).toBeGreaterThan(1.5);   // the post was not in the way
  await speed(page, 8);
  await expect.poll(() => play(page).then(p => p.lamps[lamp.i].swaying)).toBe(false);
});

test('left standing the sea lion yawns, then sleeps; a walk or a click wakes it', async ({ page }) => {
  await open(page, '#rtl');
  await speed(page, 4);
  await expect.poll(() => play(page).then(p => p.yawning), { intervals: [50], timeout: 15_000 }).toBe(true);
  expect((await play(page)).asleep).toBe(false);
  await expect.poll(() => play(page).then(p => p.asleep), { timeout: 15_000 }).toBe(true);
  const s = await state(page);
  expect(s.stageId).toBe('rtl'); expect(s.cardOpen).toBe(true);   // the nap changes nothing else
  await page.evaluate(([x, z]) => __chipflow.walkTo(x, z), [s.pos.x + 3, s.pos.z]);
  await expect.poll(() => play(page).then(p => p.asleep)).toBe(false);
  await expect.poll(() => play(page).then(p => p.asleep), { timeout: 15_000 }).toBe(true);
  await speed(page, 1);
  expect(await page.evaluate(() => __chipflow.startle())).toBe(true);
  await expect.poll(() => play(page).then(p => p.asleep)).toBe(false);
  expect((await play(page)).flying).toBe(true);
});

test('with reduced motion none of it plays', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '#rtl');
  expect(await page.evaluate(() => __chipflow.startle())).toBe(false);
  expect(await page.evaluate(() => __chipflow.play().carts.map((_, i) => __chipflow.kickCart(i)))).toEqual([false, false, false, false]);
  const from = (await state(page)).pos, lamps = (await play(page)).lamps;
  const lamp = lamps.reduce((a, b) => (Math.hypot(a.x - from.x, a.z - from.z) < Math.hypot(b.x - from.x, b.z - from.z) ? a : b));
  await page.evaluate(([x, z]) => __chipflow.walkTo(x, z), [lamp.x, lamp.z]);
  await page.waitForTimeout(3000);   // 24 s of standing at the tests' pace: long past the nap
  const p = await play(page);
  expect(p.lamps.some(l => l.swaying)).toBe(false);
  expect([p.flying, p.kicking, p.yawning, p.asleep, p.carts.some(c => c.kicked)]).toEqual([false, false, false, false, false]);
});

import { test, expect } from '@playwright/test';
import { open } from './helpers.js';
import { STATIONS, PERSON } from '../../site/data.js';

const state = page => page.evaluate(() => __chipflow.state());
const hash = page => new URL(page.url()).hash;
const noKeys = () => test.skip(test.info().project.name === 'mobile', 'no keyboard walking on phones');
const arrived = page => page.waitForFunction(() => !__chipflow.state().travelling);
// the stage card opens when the walker arrives; the walk takes frames, and frames can be slow under load
const WALK = { timeout: 30000 };
// lets the 3D view draw n more frames (a fixed wait proves nothing when frames are slow)
const frames = (page, n) => page.evaluate(n => new Promise(done => { const step = () => (n-- > 0 ? requestAnimationFrame(step) : done()); step(); }), n);
// pixels between two ground points either side of the walker: the scale of the picture around them
const scaleAtWalker = page => page.evaluate(() => {
  const { pos } = __chipflow.state(), a = __chipflow.toScreen(pos.x - 2, 0, pos.z), b = __chipflow.toScreen(pos.x + 2, 0, pos.z);
  return Math.hypot(a.x - b.x, a.y - b.y);
});
const walkerOnScreen = page => page.evaluate(() => { const { pos } = __chipflow.state(); return __chipflow.toScreen(pos.x, 0, pos.z); });

// holds a key until the page says so (frames can be slow under load), at walking pace so a step never jumps a ring;
// returns what `done` returned, read in the page at that very frame (the walker moves on until the key is up)
async function walkUntil(page, key, done, { arg = null, speed = 1 } = {}) {
  await page.evaluate(k => __chipflow.setSpeed(k), speed);
  await page.keyboard.down(key);
  try { return await (await page.waitForFunction(done, arg, { timeout: 15000 })).jsonValue(); } finally { await page.keyboard.up(key); }
}
const cardHidden = () => document.getElementById('card').hidden;
const cardShows = name => { const c = document.getElementById('card');
  return !c.hidden && c.querySelector('h2')?.textContent === name
    && { hash: location.hash, stageId: __chipflow.state().stageId, view: __chipflow.state().view, step: document.querySelector('[aria-current="step"]')?.dataset.step, entries: history.length }; };

test('the stage card stays closed until the walker arrives', async ({ page }) => {
  await open(page); await page.evaluate(() => __chipflow.setSpeed(1));
  await page.click('[data-step="syn"]');
  const s = await page.evaluate(() => ({ ...__chipflow.state(), hidden: document.getElementById('card').hidden }));
  expect(s.travelling).toBe(true); expect(s.hidden).toBe(true); expect(s.cardOpen).toBe(false);
  await expect(page.locator('#card')).toBeHidden();
  await expect(page.locator('[data-step="syn"]')).toHaveAttribute('aria-current', 'step');
  expect(hash(page)).toBe('#syn');
  await page.evaluate(() => __chipflow.setSpeed(8)); await arrived(page);
  await expect(page.locator('#card h2')).toHaveText('Synthesis');
  await expect(page.locator('#card h2')).toBeVisible();
  expect((await state(page)).cardOpen).toBe(true);
});

test('walking out of the ring closes the card and clears the address', async ({ page }) => {
  noKeys();
  await open(page, '#syn'); await expect(page.locator('#card')).toBeVisible();
  const scale = await scaleAtWalker(page);
  await walkUntil(page, 'KeyS', cardHidden);
  expect(hash(page)).toBe('');
  const s = await state(page);
  expect(s.view).toBe('overview'); expect(s.stageId).toBe(null);
  await expect(page.locator('[aria-current="step"]')).toHaveCount(0);
  // the camera stays with the walker rather than pulling back to the overview
  await page.evaluate(() => __chipflow.setSpeed(8)); await frames(page, 8);
  expect(Math.abs(await scaleAtWalker(page) / scale - 1)).toBeLessThan(0.1);
});

test('walking back into the ring opens the card again without adding history', async ({ page }) => {
  noKeys();
  await open(page, '#syn'); await expect(page.locator('#card')).toBeVisible();
  const entries = await page.evaluate(() => history.length);
  await walkUntil(page, 'KeyS', cardHidden);
  const at = await walkUntil(page, 'KeyW', cardShows, { arg: 'Synthesis' });
  expect(at).toEqual({ hash: '#syn', stageId: 'syn', view: 'stage', step: 'syn', entries });
});

test('walking into a ring replaces an open About card', async ({ page }) => {
  noKeys();
  // About is opened while standing at Architecture; stepping out of its ring and back in brings the stage card
  await open(page, '#arch'); await page.click('nav.top >> text=About'); await expect(page.locator('#card h2')).toHaveText(PERSON.name);
  await walkUntil(page, 'KeyS', () => __chipflow.state().stageId === null);
  const at = await walkUntil(page, 'KeyW', cardShows, { arg: 'Architecture' });
  expect(at).toMatchObject({ hash: '#arch', stageId: 'arch', view: 'stage', step: 'arch' });
});

test('click-to-walk into a ring arrives there', async ({ page }) => {
  await open(page); await page.click('nav.top >> text=Overview'); // puts the landing card away
  // a station whose ring is in plain sight from the overview: the nearest to the camera that no label covers (the far
  // row's rings sit behind the near row's labels and roofs, and a click on a roof goes to that building's stage).
  // Not tape-out, where arriving goes on to the finale.
  const to = await page.evaluate(stations => stations.map(s => ({ ...s, ...__chipflow.toScreen(s.pos[0], 0, s.pos[1]) }))
    .filter(s => s.id !== 'tapeout').sort((a, b) => b.y - a.y)
    .find(s => document.elementFromPoint(s.x, s.y)?.tagName === 'CANVAS'), STATIONS.map(({ id, name, pos }) => ({ id, name, pos })));
  expect(to).toBeTruthy();
  const entries = await page.evaluate(() => history.length);
  await page.mouse.click(to.x, to.y);
  await expect(page.locator('#card h2')).toHaveText(to.name, WALK);
  const s = await state(page);
  expect(s.stageId).toBe(to.id); expect(s.artifact).toBe(to.id);
  expect(hash(page)).toBe(`#${to.id}`);
  expect(await page.evaluate(() => history.length)).toBe(entries); // walked there: nothing pushed
});

test('the close button closes the card and the walker stays', async ({ page }) => {
  await open(page, '#syn');
  const scale = await scaleAtWalker(page);
  await expect(page.locator('#card [data-close]')).toHaveAttribute('aria-label', 'Close');
  await page.click('#card [data-close]');
  await expect(page.locator('#card')).toBeHidden();
  expect((await state(page)).stageId).toBe('syn');
  expect(hash(page)).toBe('');
  // the camera does not leave for the overview
  await frames(page, 8);
  expect(Math.abs(await scaleAtWalker(page) / scale - 1)).toBeLessThan(0.1);
  await page.goBack();
  await expect(page.locator('#card h2')).toHaveText('Synthesis'); await expect(page.locator('#card')).toBeVisible();
});

test('every kind of card has the close button', async ({ page }) => {
  for (const h of ['#arch', '#p=bci', '#projects', '#about']) {
    await open(page, h);
    await page.click('#card [data-close]');
    await expect(page.locator('#card'), h).toBeHidden();
    expect(hash(page), h).toBe('');
  }
});

test('a closed card stays closed until the walker leaves the ring and comes back', async ({ page }) => {
  noKeys();
  await open(page, '#syn'); await page.click('#card [data-close]'); await expect(page.locator('#card')).toBeHidden();
  // a slow step that stays inside the ring opens nothing
  const z0 = (await state(page)).pos.z;
  await walkUntil(page, 'KeyS', z => __chipflow.state().pos.z > z + 0.2, { arg: z0, speed: 0.2 });
  const s = await state(page);
  expect(s.stageId).toBe('syn'); expect(s.cardOpen).toBe(false);
  await walkUntil(page, 'KeyS', () => __chipflow.state().stageId === null);
  expect((await walkUntil(page, 'KeyW', cardShows, { arg: 'Synthesis' })).hash).toBe('#syn');
});

test('Escape closes the card', async ({ page }) => {
  await open(page, '#syn'); await page.keyboard.press('Escape');
  await expect(page.locator('#card')).toBeHidden();
  expect(hash(page)).toBe(''); expect((await state(page)).stageId).toBe('syn');
  await open(page, '#about'); await page.keyboard.press('Escape');
  await expect(page.locator('#card')).toBeHidden();
  expect(hash(page)).toBe('');
});

test('a deep link to a stage opens its card at once', async ({ page }) => {
  await page.goto('/?test=1#pnr');
  await page.waitForFunction(() => window.__chipflow);
  await page.evaluate(() => __chipflow.ready);
  expect(await state(page)).toMatchObject({ stageId: 'pnr', travelling: false, cardOpen: true, view: 'stage' });
  await expect(page.locator('#card h2')).toHaveText('Place & Route');
});

test('About stays open while the walker moves', async ({ page }) => {
  await open(page, '#about');
  await page.evaluate(() => __chipflow.travelTo('rtl'));
  await expect(page.locator('#card h2')).toHaveText(PERSON.name); await expect(page.locator('#card')).toBeVisible();
  expect((await state(page)).stageId).toBe('rtl'); expect(hash(page)).toBe('#about');
});

test('a walk started from the keyboard hands focus to the card heading on arrival', async ({ page }) => {
  await open(page); await page.focus('[data-step="verif"]'); await page.keyboard.press('Enter');
  await expect(page.locator('#card h2')).toHaveText('Verification', WALK);
  expect(await page.evaluate(() => document.activeElement === document.querySelector('#card h2'))).toBe(true);
});

test('the picture slides aside for the card instead of jumping', async ({ page }) => {
  await open(page, '#syn');
  const before = await walkerOnScreen(page);
  // with time all but stopped, closing the card must leave the picture where it was
  await page.evaluate(() => __chipflow.setSpeed(0.0001));
  await page.click('#card [data-close]'); await expect(page.locator('#card')).toBeHidden();
  await frames(page, 4);
  const held = await walkerOnScreen(page);
  expect(Math.hypot(held.x - before.x, held.y - before.y)).toBeLessThan(10);
  await page.evaluate(() => __chipflow.setSpeed(8));
  await expect.poll(async () => { const p = await walkerOnScreen(page); return Math.hypot(p.x - before.x, p.y - before.y); }).toBeGreaterThan(100);
});

test('the card fades in beside the picture, it does not fly across it', async ({ page }) => {
  await open(page, '#syn');
  await page.click('#card [data-close]'); await expect(page.locator('#card')).toBeHidden();
  await page.click('[data-step="syn"]');   // asking for the stage again opens its card again
  await expect(page.locator('#card')).toBeVisible();
  // where the card is, and how solid, on the first frame of its entrance compared with where it settles
  const anim = await page.locator('#card').evaluate(el => {
    const a = el.getAnimations()[0], ms = a.effect.getTiming().duration;
    a.pause(); a.currentTime = 0;
    const r0 = el.getBoundingClientRect(), opacity = +getComputedStyle(el).opacity;
    a.finish();
    const r1 = el.getBoundingClientRect();
    return { ms, opacity, shift: Math.hypot(r0.left - r1.left, r0.top - r1.top) };
  });
  expect(anim.ms).toBeGreaterThanOrEqual(500);
  expect(anim.opacity).toBeLessThan(0.05);
  expect(anim.shift).toBeLessThanOrEqual(64);   // a short settle, not the card's whole width
});

test('walking into the tape-out ring with the keys still plays the finale', async ({ page }) => {
  noKeys();
  await open(page); await page.click('nav.top >> text=Overview'); // puts the landing card away
  // click-to-walk to a spot on the road a little before tape-out, then walk on into the ring with a key held
  const T = STATIONS.find(s => s.id === 'tapeout').pos;
  const near = await page.evaluate(([x, z]) => __chipflow.toScreen(x, 0, z), [T[0] - 6, T[1]]);
  expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, near)).toBe('CANVAS');
  await page.mouse.click(near.x, near.y);
  await page.waitForFunction(() => __chipflow.state().travelling); await arrived(page);
  expect((await state(page)).stageId).toBe(null);
  // well inside the ring before the key comes up: a person holds a key for many frames past the ring's edge
  await walkUntil(page, 'KeyD', ([x, z]) => { const s = __chipflow.state(); return s.stageId === 'tapeout' && Math.hypot(s.pos.x - x, s.pos.z - z) < 1.2; }, { arg: T });
  await page.evaluate(() => __chipflow.setSpeed(8));
  await expect.poll(async () => (await state(page)).view, { timeout: 30000 }).toBe('finale-done');
  expect((await state(page)).finaleCount).toBe(1);
});

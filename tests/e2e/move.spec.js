import { test, expect } from '@playwright/test';
import { open, shot } from './helpers.js';

const state = page => page.evaluate(() => __chipflow.state());

test('travelTo arrives and updates the laptop artifact', async ({ page }) => {
  await open(page);
  await page.evaluate(() => __chipflow.travelTo('pnr'));
  const s = await state(page);
  expect(s.stageId).toBe('pnr');
  expect(s.artifact).toBe('pnr');
  expect(s.travelling).toBe(false);
  await shot(page, 'person-at-pnr');
});

test('retargeting mid-walk goes to the new target without queuing', async ({ page }) => { // Review Focus 1
  await open(page);
  await page.evaluate(() => __chipflow.travelTo('arch'));
  await page.evaluate(() => { __chipflow.travelTo('tapeout'); });
  await page.waitForTimeout(300);
  await page.evaluate(() => __chipflow.travelTo('rtl'));
  await page.waitForTimeout(800);
  const s = await state(page);
  expect(s.stageId).toBe('rtl');
  expect(s.travelling).toBe(false);
});

test('walking off-road with WASD, then travelling, returns to the road first', async ({ page }) => { // Review Focus 2
  await open(page);
  await page.evaluate(() => __chipflow.travelTo('pnr'));
  await page.keyboard.down('KeyW'); // north: the lane side, no building there
  await page.waitForTimeout(600);
  await page.keyboard.up('KeyW');
  const off = (await state(page)).pos;
  expect(Math.abs(off.z - 2)).toBeGreaterThan(1);
  await page.evaluate(() => __chipflow.travelTo('syn'));
  expect((await state(page)).stageId).toBe('syn');
});

test('resize during a walk keeps the canvas matched to the window', async ({ page }) => { // Review Focus 3
  await open(page);
  const p = page.evaluate(() => __chipflow.travelTo('tapeout'));
  await page.setViewportSize({ width: 812, height: 375 });
  await p;
  expect((await page.locator('canvas').first().boundingBox()).width).toBe(812);
});

test('the walking keys leave browser shortcuts alone', async ({ page }) => {
  test.skip(test.info().project.name === 'mobile', 'no keyboard walking on phones');
  await open(page);
  const before = (await state(page)).pos;
  // dispatchEvent returns false when a listener cancelled the key: Ctrl/Cmd+D, Alt+Left and the like must get through
  const press = init => page.evaluate(init => document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })), init);
  expect(await press({ code: 'KeyD', ctrlKey: true })).toBe(true);
  expect(await press({ code: 'KeyD', metaKey: true })).toBe(true);
  expect(await press({ code: 'ArrowLeft', altKey: true })).toBe(true);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))));
  expect((await state(page)).pos).toEqual(before);        // and none of them walked
  expect(await press({ code: 'KeyD' })).toBe(false);       // the plain key is still ours
  await page.evaluate(() => document.body.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD', bubbles: true })));
});

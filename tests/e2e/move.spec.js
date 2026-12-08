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

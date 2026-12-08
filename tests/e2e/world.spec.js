import { test, expect } from '@playwright/test';
import { open, expectLabelsInViewport, shot, BASE } from './helpers.js';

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

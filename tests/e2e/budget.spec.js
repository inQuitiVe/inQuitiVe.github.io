import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

test('first load ≤ 1.5 MB, draw calls and triangles bounded', async ({ page }) => {
  // uncompressed sizes from Content-Length: an upper bound on what the host sends once it compresses text
  let bytes = 0; page.on('response', r => { bytes += Number(r.headers()['content-length'] ?? 0); });
  await open(page); await page.waitForLoadState('networkidle');
  expect(bytes).toBeGreaterThan(600_000);            // three.js alone is larger: proves the count is real
  expect(bytes).toBeLessThanOrEqual(1_500_000);
  const info = await page.evaluate(() => __chipflow.renderer.info.render);
  expect(info.calls).toBeLessThanOrEqual(400); expect(info.triangles).toBeLessThanOrEqual(400_000);
});
test('meta and OG tags present', async ({ page }) => { await page.goto('/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /og\.png$/); });
test('a still of the overview stands in until the 3D view is ready, then goes', async ({ page }) => {
  await page.route('**/src/main.js', r => r.abort());                 // the 3D view never arrives
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => {
    const el = document.elementFromPoint(40, 150);                    // clear of the nav, the name card and the stepper
    return el?.className + ' ' + getComputedStyle(el).backgroundImage.includes('assets/poster.webp');
  })).toBe('poster true');
  await page.unroute('**/src/main.js');
  await open(page);
  await expect(page.locator('.poster')).toBeHidden();
});

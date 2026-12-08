import { test, expect } from '@playwright/test';

test('text version lists every project, tool and stage, with no three.js', async ({ page }) => {
  const reqs = []; page.on('request', r => reqs.push(r.url())); await page.goto('/portfolio.html');
  await expect(page.locator('#stages section')).toHaveCount(8);
  await expect(page.locator('#projects [data-project]')).toHaveCount(10);
  await expect(page.locator('#projects [data-tool]')).toHaveCount(8);
  expect(reqs.some(u => u.includes('three'))).toBe(false);
  await expect(page.locator('a[href="assets/resume.pdf"]')).toBeVisible();
});

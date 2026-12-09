import { test, expect } from '@playwright/test';

test('text version lists every project, tool and stage, with no three.js', async ({ page }) => {
  const reqs = []; page.on('request', r => reqs.push(r.url())); await page.goto('/portfolio.html');
  await expect(page.locator('#stages section')).toHaveCount(10);   // seven stages and three branches
  await expect(page.locator('#projects [data-project]')).toHaveCount(13);
  await expect(page.locator('#projects a[href="assets/docs/croc-riscv-report.pdf"]')).toHaveCount(1);
  await expect(page.locator('#projects [data-tool]')).toHaveCount(9);
  await expect(page.locator('.masthead .contact a', { hasText: 'LeetCode' })).toHaveAttribute('href', 'https://leetcode.com/u/inqui/');
  // an entry may hold its own list of links: count the entries themselves
  await expect(page.locator('.masthead [data-list="experience"] > li')).toHaveCount(4);
  await expect(page.locator('.masthead [data-list="research"] > li')).toHaveCount(3);
  await expect(page.locator('.masthead [data-list="publications"] > li')).toHaveCount(6);
  await expect(page.locator('.masthead [data-list="publications"] a')).toHaveCount(2);
  await expect(page.locator('.masthead .contact a', { hasText: 'Google Scholar' })).toHaveAttribute('href', 'https://scholar.google.com/citations?user=0iCXfjAAAAAJ&hl=en');
  expect(reqs.some(u => u.includes('three'))).toBe(false);
  await expect(page.locator('a[href="assets/resume.pdf"]')).toBeVisible();
});
test('the 3D page’s card styles do not leak into the text version', async ({ page }) => {
  await page.goto('/portfolio.html');
  // intro lines are ordinary text in the flow (not the landing card), and each contact link is one line of its own
  const r = await page.evaluate(() => ({
    fixed: [...document.querySelectorAll('#portfolio *')].filter(e => getComputedStyle(e).position === 'fixed').length,
    wrapped: [...document.querySelectorAll('.contact a')].filter(a => a.getBoundingClientRect().height > 40 || a.scrollWidth > a.clientWidth + 1).length,
  }));
  expect(r).toEqual({ fixed: 0, wrapped: 0 });
});

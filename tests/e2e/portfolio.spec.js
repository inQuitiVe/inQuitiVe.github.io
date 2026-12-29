import { test, expect } from '@playwright/test';

test('text version lists every project, tool, role and publication, with no three.js', async ({ page }) => {
  const reqs = []; page.on('request', r => reqs.push(r.url())); await page.goto('/portfolio.html');
  await expect(page.locator('#projects [data-project]')).toHaveCount(15);
  await expect(page.locator('#projects [data-tool]')).toHaveCount(5);
  await expect(page.locator('#projects a[href="assets/docs/croc-riscv-report.pdf"]')).toHaveCount(1);
  await expect(page.locator('.hero .contact a', { hasText: 'LeetCode' })).toHaveAttribute('href', 'https://leetcode.com/u/inqui/');
  await expect(page.locator('.hero .contact a', { hasText: 'Google Scholar' })).toHaveAttribute('href', 'https://scholar.google.com/citations?user=0iCXfjAAAAAJ&hl=en');
  // an entry may hold its own list of links: count the entries themselves
  await expect(page.locator('[data-list="news"] > li')).toHaveCount(6);
  await expect(page.locator('[data-list="education"] > li')).toHaveCount(2);
  await expect(page.locator('[data-list="experience"] > li')).toHaveCount(5);
  await expect(page.locator('[data-list="research"] > li')).toHaveCount(4);
  await expect(page.locator('[data-list="publications"] > li')).toHaveCount(6);
  await expect(page.locator('[data-list="publications"] a')).toHaveCount(3);
  // Eric's own name is set in bold once in every author list
  await expect(page.locator('[data-list="publications"] .authors strong')).toHaveCount(6);
  expect(reqs.some(u => u.includes('three'))).toBe(false);
  await expect(page.locator('.hero a[href="assets/resume.pdf"]')).toBeVisible();
  await expect(page.locator('.topbar a[href="index.html"]')).toBeVisible();
});

test('every top-bar link leads to a section of the page', async ({ page }) => {
  await page.goto('/portfolio.html');
  const hrefs = await page.locator('.topbar a[href^="#"]').evaluateAll(as => as.map(a => a.getAttribute('href')));
  expect(hrefs).toEqual(['#about', '#about', '#news', '#publications', '#projects']);
  for (const href of new Set(hrefs)) await expect(page.locator(href)).toHaveCount(1);
});

test('a project’s stage notes are folded under its card until opened', async ({ page }) => {
  await page.goto('/portfolio.html');
  const card = page.locator('[data-project="bci"]');
  await expect(card.locator('.notes')).toBeHidden();
  await card.locator('summary').click();
  await expect(card.locator('.notes > li')).toHaveCount(7);
  await expect(card.locator('.notes')).toContainText('86.1% MAC utilization');
});

// Eric, 2026-12-26: work that is not a chip has a place on this page, and only here
test('the text version has a section for work that is not a chip; the 3D city does not name it', async ({ page }) => {
  const { BEYOND } = await import('../../site/data.js');
  await page.goto('/portfolio.html');
  await expect(page.locator('#beyond h3')).toHaveText(BEYOND.map(b => b.name));
  for (const [i, b] of BEYOND.entries()) { // a card links to its code only where that is public
    expect(await page.locator('#beyond .proj').nth(i).locator('a').evaluateAll(l => l.map(a => a.getAttribute('href')))).toEqual((b.links ?? []).map(l => l.href));
  }
  await page.goto('/?test=1#projects'); await expect(page.locator('#card h2')).toHaveText('Projects');
  for (const b of BEYOND) await expect(page.locator('#card')).not.toContainText(b.name);
});

test('every picture of the text version is there, and a publication shows whose picture it is where its licence asks', async ({ page }) => {
  await page.goto('/portfolio.html');
  const broken = await page.evaluate(async () => { const l = [...document.images]; for (const i of l) i.loading = 'eager'; const ok = await Promise.all(l.map(i => i.decode().then(() => true, () => false))); return l.filter((_, k) => !ok[k]).map(i => i.src); });
  expect(broken).toEqual([]);
  await expect(page.locator('[data-list="publications"] .credit')).toHaveText(['Fig. 2d, CC BY 4.0']);
});

test('the 3D page’s card styles do not leak into the text version', async ({ page }) => {
  await page.goto('/portfolio.html');
  // nothing is pinned over the page, each contact link is one line of its own, and nothing reaches past the window's sides
  const r = await page.evaluate(() => ({
    fixed: [...document.querySelectorAll('#portfolio *')].filter(e => getComputedStyle(e).position === 'fixed').length,
    wrapped: [...document.querySelectorAll('.contact a')].filter(a => a.getBoundingClientRect().height > 40 || a.scrollWidth > a.clientWidth + 1).length,
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));
  expect(r).toEqual({ fixed: 0, wrapped: 0, sideways: false });
});

test('the text version keeps its own light page and its own button colour', async ({ page }) => {
  await page.goto('/portfolio.html');
  const seen = await page.evaluate(() => ({
    world: document.documentElement.classList.contains('world'),
    html: getComputedStyle(document.documentElement).backgroundColor,
    body: getComputedStyle(document.body).backgroundColor,
    sun: getComputedStyle(document.documentElement).getPropertyValue('--sun').trim(),
  }));
  expect(seen).toEqual({ world: false, html: 'rgb(232, 224, 210)', body: 'rgb(244, 239, 230)', sun: '#e7bf5e' });
});

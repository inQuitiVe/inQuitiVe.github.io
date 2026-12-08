import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

// the stage card opens when the walker arrives; the walk takes frames, and frames can be slow under load
const WALK = { timeout: 30000 };

test('Synthesis card lists the four chips with spans, no tools section', async ({ page }) => {
  await open(page); await page.click('[data-step="syn"]');
  await expect(page.locator('#card h2')).toHaveText('Synthesis', WALK);
  await expect(page.locator('#card [data-project]')).toHaveCount(4);
  await expect(page.locator('#card [data-project="attn"]')).toContainText('ARCH → PnR');
  await expect(page.locator('#card [data-tool]')).toHaveCount(0);
  await expect(page.locator('#card [data-project="bci"]')).toContainText('Follow this chip → 05 Place & Route');
});
test('Architecture card shows the three tools', async ({ page }) => {
  await open(page, '#arch'); await expect(page.locator('#card [data-tool]')).toHaveCount(3); });
test('passing stations raises a toast', async ({ page }) => {
  await open(page, '#arch'); await page.click('[data-step="syn"]');
  await expect(page.locator('#toast')).toContainText('Passing 03 Verification'); });
test('project view lists every stage and highlights the lane', async ({ page }) => {
  await open(page, '#p=bci'); await expect(page.locator('#card [data-stage-note]')).toHaveCount(8);
  expect((await page.evaluate(() => __chipflow.lanes())).find(l => l.highlighted).id).toBe('bci'); });
test('about shows five contacts and no phone', async ({ page }) => {
  await open(page, '#about'); const t = await page.locator('#card').innerText();
  await expect(page.locator('#card .contact li')).toHaveCount(5);
  await expect(page.locator('#card .contact a', { hasText: 'LeetCode' })).toHaveAttribute('href', 'https://leetcode.com/u/inqui/');
  await expect(page.locator('#card [data-list="experience"] li')).toHaveCount(4);
  await expect(page.locator('#card [data-list="research"] li')).toHaveCount(3);
  await expect(page.locator('#card [data-list="publications"] li')).toHaveCount(6);
  expect(t).toContain('GPA 3.82/4.0 (Major 3.96/4.0)'); expect(t).toContain('Mar 2027 (expected)'); expect(t).toContain('2 ASIC tape-outs and 6 publications');
  await expect(page.locator('#card .contact a', { hasText: 'Google Scholar' })).toHaveAttribute('href', 'https://scholar.google.com/citations?user=0iCXfjAAAAAJ&hl=en');
  expect(t).toContain('c8chiu@ucsd.edu'); expect(t).not.toMatch(/\d{3}\)?[ -]\d{3}-\d{4}/); });
test('unknown deep links fall back to overview without errors', async ({ page }) => {   // Review Focus 4
  const errors = []; page.on('pageerror', e => errors.push(e));
  await open(page, '#p=nope'); expect(await page.evaluate(() => __chipflow.state().view)).toBe('overview');
  await open(page, '#zzz');    expect(await page.evaluate(() => __chipflow.state().view)).toBe('overview');
  expect(errors).toEqual([]); });
test('back button returns to the previous stage card', async ({ page }) => {   // Review Focus 4
  await open(page, '#rtl'); await page.click('[data-step="pnr"]'); await expect(page.locator('#card h2')).toHaveText('Place & Route', WALK);
  await page.goBack(); await expect(page.locator('#card h2')).toHaveText('RTL / HLS', WALK); });
test('stepper is keyboard reachable', async ({ page }) => {
  await open(page); await page.focus('[data-step="verif"]'); await page.keyboard.press('Enter');
  await expect(page.locator('#card h2')).toHaveText('Verification', WALK); });

// ---- Task 10 review fixes ----
test('a malformed deep link still starts the site', async ({ page }) => {   // review I2
  const errors = []; page.on('pageerror', e => errors.push(e));
  await open(page, '#p=%'); expect(await page.evaluate(() => __chipflow.state().view)).toBe('overview');
  expect(errors).toEqual([]); });
test('leaving for the overview during a tape-out trip does not start the finale', async ({ page }) => {   // review I1
  await open(page); await page.click('[data-step="tapeout"]'); await page.click('nav.top >> text=Overview');
  await page.waitForFunction(() => !__chipflow.state().travelling); await page.waitForTimeout(1500);
  const s = await page.evaluate(() => __chipflow.state()); expect(s.view).toBe('overview'); expect(s.finaleCount).toBe(0); });
test('the stepper fits its row and stays clear of the card', async ({ page }) => {   // review I3
  for (const [w, h] of [[768, 1024], [812, 375], [1112, 834], [740, 900], [320, 640]]) {
    await page.setViewportSize({ width: w, height: h }); await open(page, '#syn');
    const r = await page.evaluate(() => { const s = document.getElementById('stepper'), c = document.getElementById('card').getBoundingClientRect(), b = s.getBoundingClientRect();
      const overlap = innerWidth > 720 && b.right > c.left && b.bottom > c.top && b.top < c.bottom;
      return { fits: s.scrollWidth <= s.clientWidth + 1, inView: b.left >= 0 && b.right <= innerWidth, overlap }; });
    expect(r, `${w}x${h}`).toEqual({ fits: true, inView: true, overlap: false });
  } });
test('keyboard navigation inside the card keeps focus in the card, and arrows do not walk', async ({ page }) => {   // review I4
  await open(page, '#syn'); await page.waitForFunction(() => !__chipflow.state().travelling);
  await page.focus('#card [data-go="pnr"]'); await page.keyboard.press('Enter');
  await expect(page.locator('#card h2')).toHaveText('Place & Route', WALK);
  await page.waitForFunction(() => !__chipflow.state().travelling);
  expect(await page.evaluate(() => !!document.activeElement.closest('#card'))).toBe(true);
  const before = await page.evaluate(() => __chipflow.state().pos);
  await page.keyboard.down('ArrowDown'); await page.waitForTimeout(400); await page.keyboard.up('ArrowDown');
  expect(await page.evaluate(() => __chipflow.state().pos)).toEqual(before); });
test('WASD still walks after a mouse click on the stepper', async ({ page }) => {   // review M3
  test.skip(test.info().project.name === 'mobile', 'no keyboard walking on phones');
  await open(page); await page.click('[data-step="rtl"]'); await page.waitForFunction(() => !__chipflow.state().travelling);
  const before = await page.evaluate(() => __chipflow.state().pos);
  // hold the key until the walker moves (frames can be slow under load), not for a fixed time
  await page.keyboard.down('KeyS');
  await page.waitForFunction(z0 => __chipflow.state().pos.z > z0, before.z, { timeout: 10000 });
  await page.keyboard.up('KeyS'); });

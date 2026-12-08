import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

test('Synthesis card lists the four chips with spans, no tools section', async ({ page }) => {
  await open(page); await page.click('[data-step="syn"]');
  await expect(page.locator('#card h2')).toHaveText('Synthesis');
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
test('about shows three contacts and no phone', async ({ page }) => {
  await open(page, '#about'); const t = await page.locator('#card').innerText();
  expect(t).toContain('c8chiu@ucsd.edu'); expect(t).not.toMatch(/\d{3}\)?[ -]\d{3}-\d{4}/); });
test('unknown deep links fall back to overview without errors', async ({ page }) => {   // Review Focus 4
  const errors = []; page.on('pageerror', e => errors.push(e));
  await open(page, '#p=nope'); expect(await page.evaluate(() => __chipflow.state().view)).toBe('overview');
  await open(page, '#zzz');    expect(await page.evaluate(() => __chipflow.state().view)).toBe('overview');
  expect(errors).toEqual([]); });
test('back button returns to the previous stage card', async ({ page }) => {   // Review Focus 4
  await open(page, '#rtl'); await page.click('[data-step="pnr"]'); await expect(page.locator('#card h2')).toHaveText('Place & Route');
  await page.goBack(); await expect(page.locator('#card h2')).toHaveText('RTL / HLS'); });
test('stepper is keyboard reachable', async ({ page }) => {
  await open(page); await page.focus('[data-step="verif"]'); await page.keyboard.press('Enter');
  await expect(page.locator('#card h2')).toHaveText('Verification'); });

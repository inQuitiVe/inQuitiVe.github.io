import { test, expect } from '@playwright/test';
import { open } from './helpers.js';

test('six lanes, highlight dims the rest', async ({ page }) => {
  await open(page); let l = await page.evaluate(() => __chipflow.lanes());
  expect(l.map(x => x.id)).toEqual(['bci', 'gcn', 'attn', 'demod', 'genesys', 'dpsa']);
  await page.evaluate(() => __chipflow.highlight('attn')); l = await page.evaluate(() => __chipflow.lanes());
  expect(l.filter(x => x.highlighted).map(x => x.id)).toEqual(['attn']);
  await page.screenshot({ path: 'test-results/lanes-attn.png' });
});

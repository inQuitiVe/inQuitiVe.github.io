import { test, expect } from '@playwright/test';
import { open } from './helpers.js';
import { NETLIST, GEN, CHECKS } from '../../site/src/lib/thought.js';

for (const id of ['start', 'arch', 'rtl', 'verif', 'syn', 'pnr', 'signoff', 'tapeout', 'auto', 'bist', 'fpga']) test(`${id}: demo timings and screenshot`, async ({ page }) => {
  await open(page); await page.evaluate(i => __chipflow.travelTo(i), id);
  let t = Date.now(); await page.evaluate(i => __chipflow.demo(i, 'full'), id);  expect(Date.now() - t).toBeLessThan(3200 / 8 + 500);
  t = Date.now();     await page.evaluate(i => __chipflow.demo(i, 'short'), id); expect(Date.now() - t).toBeLessThan(1200 / 8 + 500);
  await page.screenshot({ path: `test-results/station-${id}.png` });
});
test('reduced motion: demos resolve at once', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage(); await open(page);
  await page.evaluate(() => __chipflow.setSpeed(1));
  const t = Date.now(); await page.evaluate(() => __chipflow.demo('verif', 'full')); expect(Date.now() - t).toBeLessThan(200);
});

// A rebuilt station must stand finished however it was reached: never visited, after the long demonstration, after the
// short one that later visits get, and after only the short one. What it shows then comes from the same data as the
// thought bubble (lib/thought.js). Stopped at its first frame, it shows none of it yet.
const FINISHED = {
  syn: s => { expect(s.cells).toEqual(NETLIST.cells.map(c => c.type)); expect(s.wired).toBe(true); },
  auto: s => { expect(s.variants).toEqual(GEN); expect(s.shown).toBe(GEN.at(-1)); },
  signoff: s => { expect(s.lamps).toEqual(CHECKS.map(() => true)); expect(s.stamped).toBe(true); },
};
const STARTING = {
  syn: s => { expect(s.cells).toEqual([]); expect(s.wired).toBe(false); },
  auto: s => expect(s.variants).toEqual([]),
  signoff: s => { expect(s.lamps).toEqual(CHECKS.map(() => false)); expect(s.stamped).toBe(false); },
};
for (const id of Object.keys(FINISHED)) test(`${id}: stands finished however it was reached, and shows what the thought bubble shows`, async ({ page }) => {
  test.setTimeout(120000);   // the site is loaded twice
  await open(page);
  const look = p => p.evaluate(i => __chipflow.stationState(i), id);
  const never = await look(page);
  FINISHED[id](never);
  await page.evaluate(i => __chipflow.demo(i, 'full'), id);
  expect(await look(page)).toEqual(never);
  await page.evaluate(i => __chipflow.demo(i, 'short'), id);
  expect(await look(page)).toEqual(never);
  await open(page);   // loaded afresh: a visit that gets only the short one
  await page.evaluate(i => __chipflow.demo(i, 'short'), id);
  expect(await look(page)).toEqual(never);
  // the clock stopped on the demonstration's first frame: nothing is made yet
  STARTING[id](await page.evaluate(i => { __chipflow.setSpeed(0); __chipflow.demo(i, 'full'); return __chipflow.stationState(i); }, id));
});

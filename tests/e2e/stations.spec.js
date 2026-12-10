import { test, expect } from '@playwright/test';
import { open } from './helpers.js';
import { NETLIST, GEN, CHECKS, MAC_SV, LAYOUT, STIMULUS, MARCH, wave, dies } from '../../site/src/lib/thought.js';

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
  arch: s => { expect(s.blocks).toEqual(['×', '+', 'acc']); expect(s.feedback).toBe(true); },
  rtl: s => { expect(s.lines).toBe(MAC_SV.length); expect(s.checked).toBe(true); },
  pnr: s => expect(s).toEqual({ cells: LAYOUT.cells.length, segs: LAYOUT.routes.reduce((n, r) => n + r.segs.length, 0), vias: LAYOUT.routes.reduce((n, r) => n + r.vias.length, 0) }),
  verif: s => expect(s).toEqual({ wall: 'fixed', passed: STIMULUS.length, vectors: STIMULUS.length }),
  // the wafer the bubble draws: dies(100, 22)
  tapeout: s => expect(s).toEqual({ dies: dies(100, 22).length, masked: true, wafer: 'up' }),
  // the march has run every address; the column the bad cell is in has been swapped for the spare one
  bist: s => {
    const col = MARCH.bad % 8;
    expect(s.ptr).toBe(MARCH.cells); expect(s.spare).toBe(col); expect(s.pass).toBe(true);
    expect(s.cells).toEqual(Array.from({ length: MARCH.cells }, (_, i) => (i === MARCH.bad ? 'bad' : i % 8 === col ? 'out' : '1')));
  },
  fpga: s => expect(s).toEqual({ acc: wave().at(-1).acc, leds: [1, 1, 1, 0, 0] }),
};
const STARTING = {
  syn: s => { expect(s.cells).toEqual([]); expect(s.wired).toBe(false); },
  auto: s => expect(s.variants).toEqual([]),
  signoff: s => { expect(s.lamps).toEqual(CHECKS.map(() => false)); expect(s.stamped).toBe(false); },
  arch: s => expect(s).toEqual({ blocks: [], feedback: false }),
  rtl: s => expect(s).toEqual({ lines: 0, checked: false }),
  pnr: s => expect(s).toEqual({ cells: LAYOUT.cells.length - 1, segs: 0, vias: 0 }),   // the crane still holds the last cell
  verif: s => expect(s).toEqual({ wall: 'run', passed: 0, vectors: STIMULUS.length }),
  tapeout: s => { expect(s.masked).toBe(false); expect(s.wafer).toBe('down'); },
  bist: s => expect(s).toEqual({ ptr: 0, cells: Array(MARCH.cells).fill('0'), spare: null, pass: false }),
  fpga: s => expect(s).toEqual({ acc: 0, leds: [0, 0, 0, 0, 0] }),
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

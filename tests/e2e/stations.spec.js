import { test, expect } from '@playwright/test';
import { open } from './helpers.js';
import { NETLIST, GENERIC, GEN, CHECKS, MAC_SV, LAYOUT, STIMULUS, MARCH, wave, dies } from '../../site/src/lib/thought.js';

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
  syn: s => { expect(s.cells).toEqual(NETLIST.cells.map(c => c.type)); expect(s.wired).toBe(true); expect(s.gates).toBe(0); },   // no gate is left without a cell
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
  syn: s => { expect(s.cells).toEqual([]); expect(s.wired).toBe(false); expect(s.gates).toBe(0); },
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

// Eric, 2026-12-12: the demonstration did not look like synthesis (cells set down one by one on a bare board, the
// wires last). It now goes the way a tool does: translate, optimise, map. The logic is drawn first, wired, in gates of
// no library, one more than the netlist has (GENERIC); the spare one is taken out; only then does a cell come for each.
test('syn: gates of no library first, the spare one optimised away, then a cell for each gate', async ({ page }) => {
  test.setTimeout(180000);
  // the page's clock is held and stepped by hand, so each look is at a known moment of the 3.2 s
  await page.addInitScript(() => { const real = performance.now.bind(performance); let held = null; performance.now = () => held ?? real(); window.__clock = { hold() { held = real(); }, step(ms) { held += ms; } }; });
  await open(page);
  const frame = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.evaluate(() => { __clock.hold(); __chipflow.setSpeed(1); }); await frame();
  await page.evaluate(() => { __chipflow.demo('syn', 'full'); });
  const seen = [];
  for (let t = 0; t < 3400; t += 100) { await page.evaluate(() => __clock.step(100)); await frame(); seen.push(await page.evaluate(() => __chipflow.stationState('syn'))); }
  const types = NETLIST.cells.map(c => c.type), n = types.length;
  expect(GENERIC.cells.length).toBe(n + 1);
  // translate: every gate of the unoptimised logic stands on the board before anything else happens to it
  const all = seen.findIndex(s => s.gates === n + 1), wired = seen.findIndex(s => s.wired), mapped = seen.findIndex(s => s.cells.length > 0);
  expect(all).toBeGreaterThan(0);
  seen.slice(0, all + 1).forEach((s, i) => { expect(s.cells).toEqual([]); expect(s.wired).toBe(false); if (i) expect(s.gates).toBeGreaterThanOrEqual(seen[i - 1].gates); });
  // optimise: the spare gate goes, and the wiring is the netlist's, before the first cell is set down
  expect(wired).toBeGreaterThan(all); expect(mapped).toBeGreaterThan(wired);
  expect(seen[wired]).toEqual({ cells: [], wired: true, gates: n });
  // map: each cell takes the place of one gate, in the netlist's order, until none is left
  for (const s of seen.slice(wired)) { expect(s.wired).toBe(true); expect(s.gates + s.cells.length).toBe(n); expect(s.cells).toEqual(types.slice(0, s.cells.length)); }
  FINISHED.syn(seen.at(-1));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoad, offsetPoint, laneOffset } from '../../site/src/lib/path.js';
import { lineRoute, routeAt } from '../../site/src/lib/lanes.js';
import { trainAt, trainRun, TRAIN } from '../../site/src/lib/train.js';

const road = createRoad();
const near = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);
const ends = r => r.pieces.map(p => [offsetPoint(road[p.track], p.s0, p.off), offsetPoint(road[p.track], p.s1, p.off)]);
const continuous = r => ends(r).slice(1).forEach((e, k) => { near(e[0].x, ends(r)[k][1].x); near(e[0].z, ends(r)[k][1].z); });

// A line is one route: every stop of the project in flow order, on one unbroken path.
test('a line through the FPGA branch goes up the branch and comes back down to carry on', () => {
  const r = lineRoute(road, 'bci', laneOffset(0));
  assert.deepEqual(r.stops.map(s => s.id), ['arch', 'rtl', 'fpga', 'syn', 'pnr', 'signoff', 'tapeout']);   // it passes Verification without stopping (Eric, 2026-12-15)
  assert.deepEqual(r.pieces.map(p => p.track), ['main', 'fpga', 'fpga', 'main']);
  continuous(r);
  r.stops.slice(1).forEach((s, k) => assert.ok(s.d > r.stops[k].d, `${s.id} comes after ${r.stops[k].id}`));
  assert.equal(r.stops[0].d, 0); near(r.stops.at(-1).d, r.length);
  // the FPGA stop is the far end of the branch
  const at = routeAt(road, r, r.stops[2].d); near(at.z, 0, 0.01);
  // each stop is beside its station
  for (const s of r.stops.filter(x => x.id !== 'fpga')) { const p = routeAt(road, r, s.d), q = road.main.pointAt(road.stationAt[s.id].s); near(Math.hypot(p.x - q.x, p.z - q.z), laneOffset(0)); }
});

test('a line with no branch is a single stretch that ends at its last stop', () => {
  const g = lineRoute(road, 'genesys', laneOffset(4));   // Eric, 2026-12-09: GeneSys ends at Verification, with no FPGA stop
  assert.deepEqual(g.stops.map(s => s.id), ['arch', 'rtl', 'verif']);
  assert.deepEqual(g.pieces.map(p => p.track), ['main']); continuous(g); near(g.stops.at(-1).d, g.length);
  const a = lineRoute(road, 'attn', laneOffset(2));
  assert.deepEqual(a.stops.map(s => s.id), ['rtl', 'verif', 'syn', 'pnr']); assert.equal(a.pieces.length, 1);
  assert.equal(lineRoute(road, 'packet', 0), null); assert.equal(lineRoute(road, 'dpsa', 0), null); assert.equal(lineRoute(road, 'cnn', 0), null);
});

test('the line on the left of the road runs from the AUTO branch, by the BIST branch, to Verification', () => {
  const m = lineRoute(road, 'mbist', 0);
  assert.deepEqual(m.stops.map(s => s.id), ['auto', 'rtl', 'bist', 'verif']); continuous(m);
  m.stops.slice(1).forEach((s, k) => assert.ok(s.d > m.stops[k].d, `${s.id} comes after ${m.stops[k].id}`));
  assert.equal(m.stops[0].d, 0); near(m.stops[3].d, m.length);
  const [first, bist, last] = [0, m.stops[2].d, m.length].map(d => routeAt(road, m, d)), v = road.main.pointAt(road.stationAt.verif.s);
  near(first.z, -26); near(bist.z, -26); assert.ok(first.x < bist.x);
  assert.ok(Math.hypot(last.x - v.x, last.z - v.z) < 3, 'beside the Verification stop');
});

test('routeAt gives the point and the way the train faces', () => {
  const a = lineRoute(road, 'attn', laneOffset(2));
  const p = routeAt(road, a, 3);   // just after RTL, on the first row: heading east
  near(p.z, -20 + laneOffset(2)); near(Math.sin(p.heading), 1); near(Math.cos(p.heading), 0);
  const m = lineRoute(road, 'mbist', 0), q = routeAt(road, m, 1);   // coming down the AUTO branch: heading south
  near(Math.cos(q.heading), 1); near(Math.sin(q.heading), 0);
});

// The timetable: one train, from the first stop to the last, pausing at every stop, never backwards.
const ds = [0, 20, 30, 80];
test('the train waits at the first stop, then leaves', () => {
  assert.deepEqual(trainAt(ds, 0), { d: 0, stop: 0, show: 0 });
  const w = trainAt(ds, TRAIN.wait * 0.9); assert.equal(w.d, 0); assert.equal(w.stop, 0); assert.equal(w.show, 1);
  const go = trainAt(ds, TRAIN.wait + 0.3); assert.ok(go.d > 0 && go.d < 20); assert.equal(go.stop, null);
});

test('it calls at every stop in order and never runs backwards', () => {
  const calls = []; let last = -1, period = null;
  for (let t = 0; t < 60; t += 0.02) {
    const a = trainAt(ds, t);
    if (a.d < last - 1e-9) { period = t; break; }   // the only step back is the start of the next run
    last = a.d;
    if (a.stop !== null && calls.at(-1) !== a.stop) calls.push(a.stop);
  }
  assert.deepEqual(calls, [0, 1, 2, 3]);
  assert.ok(period !== null, 'the run repeats');
  const again = trainAt(ds, period + 0.05); assert.equal(again.d, 0); assert.equal(again.stop, 0);
});

test('it pauses at each stop long enough to be seen there', () => {
  const held = [0, 0, 0, 0];
  for (let t = 0; t < 30; t += 0.01) { const a = trainAt(ds, t, { loop: false }); if (a.stop !== null) held[a.stop] += 0.01; }
  assert.ok(held[1] >= TRAIN.dwell - 0.05 && held[2] >= TRAIN.dwell - 0.05, held.join());
});

test('one leg: it leaves the stop the walker is at, and waits at the next for them', () => {
  const o = { from: 1, to: 2, loop: false };
  assert.deepEqual(trainAt(ds, 0, o), { d: 20, stop: 1, show: 0 });
  const mid = trainAt(ds, TRAIN.wait + 0.4, o); assert.ok(mid.d > 20 && mid.d < 30);
  for (const t of [5, 50, 5000]) assert.deepEqual(trainAt(ds, t, o), { d: 30, stop: 2, show: 1 });
  assert.deepEqual(trainAt(ds, 3, { from: 2, to: 2, loop: false }), { d: 30, stop: 2, show: 1 });   // nowhere to go: it stands at the stop
});

test('a long run takes time in proportion, a short hop is not a blink', () => {
  const time = (a, b) => { let t = 0; while (trainAt([0, b - a], t, { loop: false }).stop !== 1) t += 0.01; return t - TRAIN.wait; };
  assert.ok(time(0, 2) >= TRAIN.minLeg - 0.02);
  near(time(0, 160), 160 / TRAIN.speed, 0.05);
});

test('which run the train makes: round the whole line, one leg, or none', () => {
  const ids = ['rtl', 'verif', 'syn', 'pnr'];
  assert.deepEqual(trainRun(ids), { from: 0, to: 3, loop: true });
  assert.deepEqual(trainRun(ids, { from: 'verif', to: 'syn' }), { from: 1, to: 2, loop: false });
  // sent to a stop from somewhere that is not before it on the line: it is simply there
  assert.deepEqual(trainRun(ids, { from: 'arch', to: 'syn' }), { from: 2, to: 2, loop: false });
  assert.deepEqual(trainRun(ids, { from: 'pnr', to: 'verif' }), { from: 1, to: 1, loop: false });
  assert.deepEqual(trainRun(ids, { from: 'rtl', to: 'tapeout' }), { from: 0, to: 3, loop: true });   // not a stop of this line
  // reduced motion: it stands where it would have ended up, or at the first stop
  assert.deepEqual(trainRun(ids, null, true), { from: 0, to: 0, loop: false });
  assert.deepEqual(trainRun(ids, { from: 'verif', to: 'syn' }, true), { from: 2, to: 2, loop: false });
});

test('the CIM estimator and TriOpt lines run from ARCH to the AUTO stop', () => {
  for (const id of ['triopt', 'cim-estimator']) {
    const r = lineRoute(road, id, 0);
    assert.deepEqual(r.stops.map(s => s.id), ['arch', 'auto']); continuous(r);
    assert.equal(r.stops[0].d, 0); near(r.stops[1].d, r.length);
    const first = routeAt(road, r, 0), last = routeAt(road, r, r.length);
    near(first.x, -17); near(last.z, -26); assert.ok(last.x < -4);
  }
});

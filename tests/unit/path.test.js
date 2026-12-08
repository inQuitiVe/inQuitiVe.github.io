import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STOPS } from '../../site/data.js';
import { createRoad, offsetPoint } from '../../site/src/lib/path.js';

const road = createRoad();
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`);

test('main road length and station arc-lengths', () => {
  near(road.main.length, 254.750);
  assert.deepEqual(road.tracks, ['main', 'auto', 'bist', 'fpga']);
  near(road.join.auto, 48.137); near(road.join.bist, 72.137); near(road.join.fpga, 140.905);
  for (const [id, len] of [['auto', 6], ['bist', 6], ['fpga', 8.5]]) { near(road[id].length, len); near(road.stationAt[id].s, len); assert.equal(road.stationAt[id].track, id); }
  const s = Object.fromEntries(Object.entries(road.stationAt).map(([k, v]) => [k, v.s]));
  near(s.arch, 35.137); near(s.rtl, 60.137); near(s.verif, 128.905); near(s.syn, 152.905); near(s.pnr, 196.750);
  near(s.signoff, 214.750); near(s.tapeout, 236.750);
  near(s.start, 3); assert.equal(road.stationAt.start.track, 'main');   // the start station, where the walker first stands
});
test('every station pos lies on the road', () => {
  for (const st of STOPS) {
    const t = road.stationAt[st.id]; const p = road[t.track].pointAt(t.s); near(p.x, st.pos[0]); near(p.z, st.pos[1]);
  }
});
test('road is continuous', () => {
  for (let s = 0; s < road.main.length - 0.5; s += 0.5) {
    const a = road.main.pointAt(s), b = road.main.pointAt(s + 0.5); assert.ok(Math.hypot(a.x - b.x, a.z - b.z) <= 0.5001);
  }
});
test('nearest inverts pointAt', () => {
  for (const s of [5, 70, 110, 160, 230]) {
    const p = road.main.pointAt(s); const n = road.main.nearest(p.x, p.z); near(n.s, s); near(n.d, 0);
  }
});
test('positive offset is right of travel', () => { const p = offsetPoint(road.main, 40, 2); near(p.z, -18); });   // on the first row, heading east: right is south
test('the rows are set apart so a sign over a building has open ground behind it, and the die holds them all', () => {
  const [r1, r2, r3] = ['arch', 'verif', 'pnr'].map(id => STOPS.find(s => s.id === id).pos[1]);
  assert.ok(r2 - r1 >= 26, `second row ${r2 - r1} behind the first`);   // its buildings stand past the lanes, so it needs the most room
  assert.ok(r3 - r2 >= 19, `third row ${r3 - r2} behind the second`);
  const b = road.bounds;
  for (let s = 0; s <= road.main.length; s += 0.5) for (const o of [-1.6, 5.4]) {
    const p = offsetPoint(road.main, Math.min(s, road.main.length), o);
    if (s > 2 && s < road.main.length - 2) assert.ok(p.x > b.x0 + 2 && p.x < b.x1 - 2 && p.z > b.z0 + 2 && p.z < b.z1 - 2, `${s}/${o}: ${JSON.stringify(p)}`);
  }
});

test('the walk starts on the open ground left of the second row and winds up into the first', () => {
  const at = id => { const a = road.stationAt[id]; return road[a.track].pointAt(a.s); };
  const start = at('start'), arch = at('arch'), syn = at('syn');
  assert.ok(start.z > arch.z + 12 && start.z < syn.z - 8, `start z ${start.z}`);   // between the rows, not on the first
  assert.ok(start.x < arch.x - 15 && start.x < syn.x - 15, `start x ${start.x}`);   // and well to the left of both
  const t0 = road.main.tangentAt(road.stationAt.start.s); near(t0.x, 1); near(t0.z, 0);   // setting off eastwards
  const first = ['arch', 'auto', 'rtl', 'bist'].map(id => road.stationAt[id].track === 'main' ? road.stationAt[id].s : road.join[id]).map(s => road.main.pointAt(s).x);
  for (let i = 1; i < first.length; i++) assert.ok(first[i] - first[i - 1] >= 12, `first-row stops ${first}`);   // evenly spread, none crowded
});

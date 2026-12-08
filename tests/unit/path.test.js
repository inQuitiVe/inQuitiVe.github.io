import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STOPS } from '../../site/data.js';
import { createRoad, offsetPoint } from '../../site/src/lib/path.js';

const road = createRoad();
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`);

test('main road length and station arc-lengths', () => {
  near(road.main.length, 237.115);
  assert.deepEqual(road.tracks, ['main', 'auto', 'bist', 'fpga']);
  near(road.join.auto, 30.5); near(road.join.bist, 45.5); near(road.join.fpga, 61);
  for (const id of ['auto', 'bist', 'fpga']) { near(road[id].length, 10); near(road.stationAt[id].s, 10); assert.equal(road.stationAt[id].track, id); }
  const s = Object.fromEntries(Object.entries(road.stationAt).map(([k, v]) => [k, v.s]));
  near(s.arch, 22); near(s.rtl, 38); near(s.verif, 54); near(s.syn, 108.558); near(s.pnr, 132.558);
  near(s.signoff, 195.115); near(s.tapeout, 223.115);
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
test('positive offset is right of travel', () => { const p = offsetPoint(road.main, 10, 2); near(p.z, -18); });

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoad, ROAD_HALF, laneOffset, LANE_HALF } from '../../site/src/lib/path.js';
import { footprintRect } from '../../site/src/lib/layout.js';
import { STOPS } from '../../site/data.js';
import { cityBlocks, roadSide, bondWires, VIEW_SLOPE, PACKAGE, PITCH_X, PITCH_Z, INSET_X, INSET_Z } from '../../site/src/lib/city.js';

const road = createRoad(), plots = STOPS.map(s => footprintRect(road, s.id)), blocks = cityBlocks(road, plots);
const rect = b => ({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2 });
const overlap = (a, b, m = 0) => a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.z0 < b.z1 + m && b.z0 < a.z1 + m;
// the strip beside a road that nothing may stand on or hide: the road itself, and on its right the lanes
const LANES = laneOffset(6) + LANE_HALF, kept = (x, z) => road.tracks.some(t => { const n = roadSide(road[t], x, z); return n.d < (n.right ? LANES + 0.3 : ROAD_HALF + 0.4); });

test('the floorplan is a few blocks of two kinds, the same every time', () => {
  assert.ok(blocks.length >= 20 && blocks.length <= 30, `${blocks.length} blocks`);
  assert.deepEqual([...new Set(blocks.map(b => b.kind))].sort(), ['cells', 'macro']);
  assert.deepEqual(cityBlocks(road, plots), blocks);
});

test('every block lies on the grid the silicon draws: between two straps, and on whole rows between two rails', () => {
  const b = road.bounds, whole = v => Math.abs(v - Math.round(v)) < 1e-6;
  for (const k of blocks) {
    const r = rect(k);
    assert.ok(whole((r.x0 - INSET_X - (b.x0 + PITCH_X / 2)) / PITCH_X) && whole((r.x1 + INSET_X - (b.x0 + PITCH_X / 2)) / PITCH_X), `straps: ${JSON.stringify(k)}`);
    assert.ok(whole((b.z1 - PITCH_Z / 2 - (r.z1 + INSET_Z)) / PITCH_Z) && whole((b.z1 - PITCH_Z / 2 - (r.z0 - INSET_Z)) / PITCH_Z), `rails: ${JSON.stringify(k)}`);
    assert.ok(Math.abs(k.w - (k.cols * PITCH_X - 2 * INSET_X)) < 1e-9 && Math.abs(k.d - (k.rows * PITCH_Z - 2 * INSET_Z)) < 1e-9);
  }
});

test('no block stands on a road, a lane or another block or crowds a plot, and all stay inside the pad ring', () => {
  const b = road.bounds;
  blocks.forEach((a, i) => {
    const r = rect(a);
    assert.ok(r.x0 >= b.x0 + 3 && r.x1 <= b.x1 - 3 && r.z0 >= b.z0 + 3 && r.z1 <= b.z1 - 3, JSON.stringify(a));
    plots.forEach(p => assert.ok(!overlap(r, p, 2.5), `block ${i} crowds a plot`));   // open ground round every station
    blocks.slice(i + 1).forEach(o => assert.ok(!overlap(r, rect(o)), `blocks ${i} overlap`));   // two may share a strap or a rail
    for (let x = r.x0; x <= r.x1; x += 0.5) for (let z = r.z0; z <= r.z1; z += 0.5) assert.ok(!kept(x, z), `block ${i} at ${x},${z}`);
  });
});

test('no block is tall enough to hide a road or a lane behind it from the camera', () => {
  for (const b of blocks) {
    const r = rect(b);
    for (let x = r.x0; x <= r.x1; x += 0.5) for (const k of [0.34, 0.67, 1])
      assert.ok(!kept(x, r.z0 - b.h * VIEW_SLOPE * k), `${b.kind} h ${b.h} at ${b.x},${b.z}`);
  }
  assert.ok(Math.max(...blocks.map(b => b.h)) <= 0.3, 'the stations are the only buildings');
});

test('the open ground on both sides of the first rows is built on, not only one side', () => {
  const mid = (road.bounds.x0 + road.bounds.x1) / 2, rows = [[-20, 8.5], [8.5, 27.5]];
  for (const [za, zb] of rows) for (const left of [true, false])
    assert.ok(blocks.filter(b => b.z > za && b.z < zb && (b.x < mid) === left).length >= 3, `${left ? 'left' : 'right'} of ${za}..${zb}`);
});

test('bond wires run from pads on the die out to the package around it', () => {
  const b = road.bounds, wires = bondWires(b, [[b.x0 + 1.6, 0], [10, b.z0 + 1.6], [b.x1 - 1.6, 5], [-4, b.z1 - 1.6]]);
  assert.equal(wires.length, 4);
  const out = p => p.x < b.x0 || p.x > b.x1 || p.z < b.z0 || p.z > b.z1;
  for (const w of wires) {
    assert.ok(!out(w.from) && out(w.to), JSON.stringify(w));
    assert.ok(w.to.x > b.x0 - PACKAGE && w.to.x < b.x1 + PACKAGE && w.to.z > b.z0 - PACKAGE && w.to.z < b.z1 + PACKAGE);
    assert.ok(w.peak > 0.8);
  }
  assert.ok(Math.abs(wires[0].to.z - 0) < 1e-9 && wires[0].to.x < b.x0);   // straight out from its side
});

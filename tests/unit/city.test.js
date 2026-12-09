import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoad, ROAD_HALF, laneOffset, LANE_HALF } from '../../site/src/lib/path.js';
import { footprintRect } from '../../site/src/lib/layout.js';
import { STOPS } from '../../site/data.js';
import { cityBlocks, blockCells, roadSide, bondWires, VIEW_SLOPE, PACKAGE } from '../../site/src/lib/city.js';

const road = createRoad(), plots = STOPS.map(s => footprintRect(road, s.id)), blocks = cityBlocks(road, plots);
const rect = b => ({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2 });
const overlap = (a, b, m = 0) => a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.z0 < b.z1 + m && b.z0 < a.z1 + m;
// the strip beside a road that nothing may stand on or hide: the road itself, and on its right the lanes
const LANES = laneOffset(6) + LANE_HALF, kept = (x, z) => road.tracks.some(t => { const n = roadSide(road[t], x, z); return n.d < (n.right ? LANES + 0.3 : ROAD_HALF + 0.4); });

test('the die is built up like a city: many blocks of three kinds, the same every time', () => {
  assert.ok(blocks.length >= 45, `${blocks.length} blocks`);
  for (const kind of ['cells', 'macro', 'tower']) assert.ok(blocks.some(b => b.kind === kind), kind);
  assert.deepEqual(cityBlocks(road, plots), blocks);
});

test('no block stands on a road, a lane, a plot or another block, and all stay inside the pad ring', () => {
  const b = road.bounds;
  blocks.forEach((a, i) => {
    const r = rect(a);
    assert.ok(r.x0 >= b.x0 + 3 && r.x1 <= b.x1 - 3 && r.z0 >= b.z0 + 3 && r.z1 <= b.z1 - 3, JSON.stringify(a));
    plots.forEach(p => assert.ok(!overlap(r, p, 1), `block ${i} on a plot`));
    blocks.slice(i + 1).forEach(o => assert.ok(!overlap(r, rect(o), 0.5), `blocks ${i} overlap`));
    for (let x = r.x0; x <= r.x1; x += 0.5) for (let z = r.z0; z <= r.z1; z += 0.5) assert.ok(!kept(x, z), `block ${i} at ${x},${z}`);
  });
});

test('no block is tall enough to hide a road or a lane behind it from the camera', () => {
  for (const b of blocks) {
    const r = rect(b);
    for (let x = r.x0; x <= r.x1; x += 0.5) for (const k of [0.34, 0.67, 1])
      assert.ok(!kept(x, r.z0 - b.h * VIEW_SLOPE * k), `${b.kind} h ${b.h} at ${b.x},${b.z}`);
  }
  assert.ok(Math.max(...blocks.map(b => b.h)) >= 1.4, 'a skyline needs some height');
});

test('the open ground on both sides of the first rows is built on, not only one side', () => {
  const mid = (road.bounds.x0 + road.bounds.x1) / 2, rows = [[-20, 8.5], [8.5, 27.5]];
  for (const [za, zb] of rows) for (const left of [true, false])
    assert.ok(blocks.filter(b => b.z > za && b.z < zb && (b.x < mid) === left).length >= 3, `${left ? 'left' : 'right'} of ${za}..${zb}`);
});

test('a cell block is filled with rows of small cells that stay inside it', () => {
  const b = blocks.find(x => x.kind === 'cells'), cells = blockCells(b), r = rect(b);
  assert.ok(cells.length >= 6);
  for (const c of cells) {
    assert.ok(c.x - c.w / 2 >= r.x0 - 1e-9 && c.x + c.w / 2 <= r.x1 + 1e-9 && c.z - c.d / 2 >= r.z0 - 1e-9 && c.z + c.d / 2 <= r.z1 + 1e-9);
    assert.ok(c.h > 0 && c.h <= b.h + 1e-9);
  }
  assert.deepEqual(blockCells(b), cells);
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

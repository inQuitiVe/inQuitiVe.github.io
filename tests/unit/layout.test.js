import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATIONS, SPUR } from '../../site/data.js';
import { createRoad, offsetPoint, laneOffset, LANE_HALF, ROAD_HALF } from '../../site/src/lib/path.js';
import { footprintRect } from '../../site/src/lib/layout.js';
import { laneRanges } from '../../site/src/lib/lanes.js';

const road = createRoad();
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`);
const overlap = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
const inside = (p, r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1;

test('no footprint overlaps another, the road or a lane, and all stay on the die', () => {
  const rects = [...STATIONS, SPUR].map(s => footprintRect(road, s.id));
  rects.forEach((a, i) => rects.slice(i + 1).forEach(b => assert.ok(!overlap(a, b), JSON.stringify([a, b]))));
  rects.forEach(r => assert.ok(r.x0 >= -40 && r.x1 <= 40 && r.z0 >= -36 && r.z1 <= 34, JSON.stringify(r)));
  const outer = laneOffset(5) + LANE_HALF;
  for (const track of ['main', 'spur'])
    for (let s = 0; s <= road[track].length; s += 0.25)
      for (let o = -ROAD_HALF; o <= outer; o += 0.25) {
        const p = offsetPoint(road[track], s, o); rects.forEach(r => assert.ok(!inside(p, r), `${track}@${s}/${o}`));
      }
});
test('laneRanges', () => {
  assert.deepEqual(laneRanges(road, 'dpsa'), { main: [22, 38], spur: null });
  const g = laneRanges(road, 'genesys'); near(g.main[1], 61); assert.deepEqual(g.spur, [0, 10]);
  assert.equal(laneRanges(road, 'mips').main, null);
});

test('every building stands on the far side of its road, so it never hides the walker from the camera', () => {
  for (const st of [...STATIONS, SPUR]) {
    const r = footprintRect(road, st.id);
    assert.ok(r.z1 < st.pos[1], `${st.id}: building z1 ${r.z1} must be north of road z ${st.pos[1]}`);
  }
});

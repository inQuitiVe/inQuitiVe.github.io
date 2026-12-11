import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoad, laneOffset, LANE_HALF } from '../../site/src/lib/path.js';
import { laneProjects } from '../../site/src/lib/content.js';
import { LAYOUT, stationFrame, toWorld, silkBars } from '../../site/src/lib/layout.js';
import { leftLane, lineRoute, routeAt } from '../../site/src/lib/lanes.js';

const road = createRoad();
// the lines as the world draws them: those on the right of travel take the lane offsets in order
let on = 0;
const routes = laneProjects().map(p => lineRoute(road, p.id, leftLane(road, p.id).pieces.length ? 0 : laneOffset(on++)));
const lanePoints = routes.flatMap(r => { const out = []; for (let d = 0; d <= r.length; d += 0.05) out.push(routeAt(road, r, d)); return out; });

test('no part of a lot\'s white outline lies on a lane', () => {
  assert.ok(lanePoints.length > 1000);
  for (const [id, { w, d }] of Object.entries(LAYOUT)) {
    const f = stationFrame(road, id), turned = Math.abs(Math.sin(f.rotY)) > 0.5;
    for (const b of silkBars(w, d)) {
      const c = toWorld(f, b.x, b.z), hx = (turned ? b.d : b.w) / 2, hz = (turned ? b.w : b.d) / 2;
      for (const q of lanePoints) {
        const gap = Math.hypot(Math.max(Math.abs(q.x - c.x) - hx, 0), Math.max(Math.abs(q.z - c.z) - hz, 0));
        assert.ok(gap >= LANE_HALF - 1e-6, `${id}: a bar at ${c.x.toFixed(2)}, ${c.z.toFixed(2)} is ${gap.toFixed(3)} from a lane's middle`);
      }
    }
  }
});

test('the outline is open towards the road and closed on the other three sides', () => {
  for (const { w, d } of Object.values(LAYOUT)) {
    const bars = silkBars(w, d);
    for (const b of bars) assert.ok(b.z + b.d / 2 <= 1e-9, 'a bar reaches in front of the lot');
    assert.ok(bars.some(b => b.w > w && b.z < -d), 'no bar behind the lot');
    for (const s of [-1, 1]) assert.ok(bars.some(b => b.d > d && Math.sign(b.x) === s && Math.abs(b.x) > w / 2), 'no bar at a side');
  }
});

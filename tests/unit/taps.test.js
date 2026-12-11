import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoad, laneOffset } from '../../site/src/lib/path.js';
import { laneProjects } from '../../site/src/lib/content.js';
import { footprintRect } from '../../site/src/lib/layout.js';
import { leftLane, lineRoute, routeAt, stopTaps } from '../../site/src/lib/lanes.js';

const road = createRoad();
// the lines as the world draws them: those on the right of travel take the lane offsets in order
let on = 0;
const routes = laneProjects().map(p => lineRoute(road, p.id, leftLane(road, p.id).pieces.length ? 0 : laneOffset(on++)));
const stops = routes.flatMap(r => r.stops.map(s => ({ id: s.id, ...routeAt(road, r, s.d) })));
const taps = stopTaps(road, routes);
const onTap = (t, q, eps = 0.06) => q.x >= Math.min(t.from.x, t.to.x) - eps && q.x <= Math.max(t.from.x, t.to.x) + eps
  && q.z >= Math.min(t.from.z, t.to.z) - eps && q.z <= Math.max(t.from.z, t.to.z) + eps;

test('every stop of every line lies on a trace of its own stage', () => {
  assert.ok(stops.length > 20);
  for (const q of stops) assert.ok(taps.some(t => t.id === q.id && onTap(t, q)), `${q.id} stop at ${q.x.toFixed(2)}, ${q.z.toFixed(2)}`);
});

test('a trace runs straight from a stop to just inside its stage\'s plot', () => {
  for (const t of taps) {
    assert.ok(Math.abs(t.from.x - t.to.x) < 1e-9 || Math.abs(t.from.z - t.to.z) < 1e-9, `${t.id} is not straight`);
    assert.ok(stops.some(q => q.id === t.id && Math.hypot(q.x - t.from.x, q.z - t.from.z) < 1e-9), `${t.id} does not start at a stop`);
    const r = footprintRect(road, t.id);
    assert.ok(t.to.x >= r.x0 && t.to.x <= r.x1 && t.to.z >= r.z0 && t.to.z <= r.z1, `${t.id} ends outside its plot`);
    const depth = Math.min(t.to.x - r.x0, r.x1 - t.to.x, t.to.z - r.z0, r.z1 - t.to.z);
    assert.ok(depth < 0.25, `${t.id} runs ${depth.toFixed(2)} into its plot`);
  }
});

test('stops in line with each other share one trace', () => {
  const rtl = taps.filter(t => t.id === 'rtl');
  assert.equal(rtl.length, 1);
  assert.equal(stops.filter(q => q.id === 'rtl').length, 8);
});

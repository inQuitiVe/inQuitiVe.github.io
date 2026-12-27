import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STOPS, PROJECTS } from '../../site/data.js';
import { createRoad, offsetPoint, laneOffset, LANE_HALF, ROAD_HALF } from '../../site/src/lib/path.js';
import { footprintRect, stationFrame, toWorld, LAYOUT } from '../../site/src/lib/layout.js';
import { laneRanges, leftLane, LEFT, LEFT_IN } from '../../site/src/lib/lanes.js';

const road = createRoad();
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`);
const overlap = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
const inside = (p, r) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1;

test('no footprint overlaps another, the road or a lane, and all stay on the die', () => {
  const rects = STOPS.map(s => footprintRect(road, s.id));
  rects.forEach((a, i) => rects.slice(i + 1).forEach(b => assert.ok(!overlap(a, b), JSON.stringify([a, b]))));
  const b = road.bounds;
  rects.forEach(r => assert.ok(r.x0 >= b.x0 && r.x1 <= b.x1 && r.z0 >= b.z0 && r.z1 <= b.z1, JSON.stringify(r)));
  const outer = laneOffset(6) + LANE_HALF;
  // lanes run beside the main road and beside a branch that chips go down; the other branches are bare road
  const laned = t => t === 'main' || Object.values(PROJECTS).some(p => p[t]);
  for (const track of road.tracks)
    for (let s = 0; s <= road[track].length; s += 0.25)
      for (let o = -ROAD_HALF; o <= (laned(track) ? outer : ROAD_HALF); o += 0.25) {
        const p = offsetPoint(road[track], s, o); rects.forEach(r => assert.ok(!inside(p, r), `${track}@${s}/${o}`));
      }
});
test('laneRanges', () => {
  const d = laneRanges(road, 'attn'); near(d.main[0], 60.137); near(d.main[1], road.stationAt.pnr.s); assert.equal(d.spur, null);
  assert.equal(laneRanges(road, 'dpsa').main, null);   // five stops, but no line of its own
  const g = laneRanges(road, 'genesys'); near(g.main[1], road.stationAt.verif.s); assert.equal(g.spur, null);   // ends at Verification, no FPGA stop
  const b = laneRanges(road, 'bci'); near(b.main[1], road.stationAt.tapeout.s); assert.deepEqual(b.spur, [0, 8.5]);
  for (const id of ['packet', 'cnn', 'hdnn', 'fpga-game']) assert.equal(laneRanges(road, id).main, null, id);   // nor have these
});

test('the FPGA branch leaves on the side the lanes run on, so a lane turns up it where the two meet', () => {
  const off = laneOffset(2), all = laneRanges(road, 'bci', off);   // a lane that goes on to Synthesis keeps going, and branches at the corner
  near(all.main[1], road.stationAt.tapeout.s); near(all.spur[0], off); near(all.spur[1], 8.5);
  const a = offsetPoint(road.main, road.join.fpga - off, off), b = offsetPoint(road.fpga, all.spur[0], off);
  near(a.x, b.x); near(a.z, b.z);   // the corner is one point
});

test('every building stands on the far side of its road, so it never hides the walker from the camera', () => {
  for (const st of STOPS) {
    const r = footprintRect(road, st.id);
    assert.ok(r.z1 < st.pos[1], `${st.id}: building z1 ${r.z1} must be north of road z ${st.pos[1]}`);
  }
});

test('stationFrame: local corners (±w/2, 0) and (±w/2, -d) land on the footprint, and local z = roadZ is the station point', () => {
  for (const st of STOPS) {
    const f = stationFrame(road, st.id), { w, d } = LAYOUT[st.id], r = footprintRect(road, st.id);
    const pts = [[-w / 2, 0], [w / 2, 0], [-w / 2, -d], [w / 2, -d]].map(([x, z]) => toWorld(f, x, z));
    near(Math.min(...pts.map(p => p.x)), r.x0); near(Math.max(...pts.map(p => p.x)), r.x1);
    near(Math.min(...pts.map(p => p.z)), r.z0); near(Math.max(...pts.map(p => p.z)), r.z1);
    const at = road.stationAt[st.id], p = road[at.track].pointAt(at.s), q = toWorld(f, 0, f.roadZ);
    near(q.x, p.x); near(q.z, p.z);
  }
});
test('stationFrame: local +x is the right hand of someone on the road facing the building', () => {
  for (const st of STOPS) {
    const f = stationFrame(road, st.id), o = toWorld(f, 0, 0), a = toWorld(f, 0, -1), b = toWorld(f, 1, 0);
    const face = { x: a.x - o.x, z: a.z - o.z }, right = { x: b.x - o.x, z: b.z - o.z };
    near(right.x, -face.z); near(right.z, face.x);
  }
});

test('no third-row stage stands straight in front of a second-row one: its sign would hang over that stage\'s ring', () => {
  const x = id => STOPS.find(s => s.id === id).pos[0];
  for (const a of ['pnr', 'signoff', 'tapeout']) for (const b of ['verif', 'syn']) assert.ok(Math.abs(x(a) - x(b)) >= 6, `${a} is ${Math.abs(x(a) - x(b))} from ${b}`);
});

test('the memory tool\'s lane runs on the left of the road: down the AUTO branch, past RTL, up the BIST branch and back, on to Verification', () => {
  const { pieces, stops } = leftLane(road, 'mbist');
  assert.deepEqual(pieces.map(p => p.track), ['auto', 'main', 'bist', 'bist', 'main']);
  assert.deepEqual(pieces.map(p => p.back === true), [false, false, false, true, false]);   // the way back is on ground already drawn
  const ends = pieces.map(p => [offsetPoint(road[p.track], p.s0, p.off), offsetPoint(road[p.track], p.s1, p.off)]);
  // it starts at the AUTO stop, turns round at the BIST stop, ends at Verification, and each corner is one point
  near(ends[0][0].z, -26); near(ends[2][1].z, -26);
  near(ends[0][1].x, ends[1][0].x); near(ends[0][1].z, ends[1][0].z);
  near(ends[1][1].x, ends[2][0].x); near(ends[1][1].z, ends[2][0].z);
  near(ends[2][1].x, ends[3][0].x); near(ends[2][1].z, ends[3][0].z); near(ends[3][1].x, ends[2][0].x); near(ends[3][1].z, ends[4][0].z);
  near(pieces[4].s1, road.stationAt.verif.s);
  // north of the road (the side the branches leave on), between the road's edge and the buildings
  near(ends[1][0].z, -20 - LEFT); near(ends[1][0].x, -4 + LEFT); near(ends[1][1].x, 20 - LEFT);
  assert.ok(LEFT - LANE_HALF >= ROAD_HALF && LEFT + LANE_HALF <= ROAD_HALF + 0.6);
  // a stop marker at each of its four stops
  assert.equal(stops.length, 4); near(stops[2].z, -26); near(stops[1].x, 8); near(stops[1].z, -20 - LEFT);
  // the lane never runs under a building
  const rects = STOPS.map(s => footprintRect(road, s.id));
  for (const p of pieces) for (let k = 0; k <= 40; k++) {
    const q = offsetPoint(road[p.track], p.s0 + (p.s1 - p.s0) * k / 40, p.off);
    rects.forEach(r => assert.ok(!inside(q, r), `${p.track}@${k}`));
  }
  assert.deepEqual(leftLane(road, 'bci'), { pieces: [], stops: [] });   // the chips keep to the right
});

// Eric, 2026-12-08: TriOpt and the CIM estimator each run from ARCH up the AUTO branch. The strip beside the road holds one lane,
// so the second runs on the road itself, just inside its edge line.
test('TriOpt and the CIM estimator run side by side on the left, from ARCH up the AUTO branch', () => {
  const a = leftLane(road, 'triopt'), b = leftLane(road, 'cim-estimator');
  for (const l of [a, b]) assert.deepEqual(l.pieces.map(p => p.track), ['main', 'auto']);
  near(-a.pieces[0].off, LEFT); near(-b.pieces[0].off, LEFT_IN);
  assert.ok(LEFT_IN + LANE_HALF <= ROAD_HALF - 0.1, 'inside the edge line');
  assert.ok(LEFT - LEFT_IN >= 2 * LANE_HALF + 0.1, 'the two do not touch');
  for (const [l, off] of [[a, LEFT], [b, LEFT_IN]]) {
    const ends = l.pieces.map(p => [offsetPoint(road[p.track], p.s0, p.off), offsetPoint(road[p.track], p.s1, p.off)]);
    near(ends[0][0].x, -17); near(ends[0][0].z, -20 - off);          // from the ARCH stop
    near(ends[0][1].x, ends[1][0].x); near(ends[0][1].z, ends[1][0].z);   // one corner
    near(ends[1][1].x, -4 - off); near(ends[1][1].z, -26);            // up the west side of the branch, to its stop
    assert.equal(l.stops.length, 2);
  }
  const rects = STOPS.map(s => footprintRect(road, s.id));
  for (const l of [a, b]) for (const p of l.pieces) for (let k = 0; k <= 40; k++) {
    const q = offsetPoint(road[p.track], p.s0 + (p.s1 - p.s0) * k / 40, p.off);
    rects.forEach(r => assert.ok(!inside(q, r), `${p.track}@${k}`));
  }
  // the memory tool shares the AUTO stop but not a stretch with them: it keeps the strip
  near(leftLane(road, 'mbist').pieces[1].off, -LEFT);
});

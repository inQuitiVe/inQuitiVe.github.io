import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoad } from '../../site/src/lib/path.js';
import { planTravel, stationsPassed, travelDuration, sampleLegs, legsLength } from '../../site/src/lib/travel.js';
import { stepFree, PERSON_R } from '../../site/src/lib/move.js';

const road = createRoad();
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} vs ${b}`);

test('main → main goes straight along the road', () =>
  assert.deepEqual(planTravel(road, { track: 'main', s: 22 }, 'syn'), [{ track: 'main', s0: 22, s1: road.stationAt.syn.s }]));
test('into the spur passes the join', () => {
  const legs = planTravel(road, { track: 'main', s: 22 }, 'fpga');
  assert.deepEqual(legs.map(l => l.track), ['main', 'fpga']); near(legs[0].s1, 140.905);
});
test('out of the spur rejoins the main road', () => {
  const legs = planTravel(road, { track: 'fpga', s: 8.5 }, 'arch');
  assert.deepEqual(legs.map(l => l.track), ['fpga', 'main']); near(legs[0].s1, 0); near(legs[1].s0, 140.905); near(legs[1].s1, 35.137);
});
test('branch to branch goes back to the main road and along it', () => {
  const legs = planTravel(road, { track: 'auto', s: 6 }, 'bist');
  assert.deepEqual(legs.map(l => l.track), ['auto', 'main', 'bist']);
  near(legs[0].s1, 0); near(legs[1].s0, 48.137); near(legs[1].s1, 72.137); near(legs[2].s1, 6);
});
test('an off-road start beside a branch joins that branch', () => {
  const legs = planTravel(road, { track: 'free', x: 18, z: -23 }, 'bist');
  assert.deepEqual(legs.map(l => l.track), ['free', 'bist']); near(legs[0].to.x, 20); near(legs[0].to.z, -23);
});
test('off-road start walks to the nearest road point first', () => {
  const legs = planTravel(road, { track: 'free', x: 0, z: -12 }, 'rtl');
  assert.equal(legs[0].track, 'free'); near(legs[0].to.z, -20); near(legs[0].to.x, 0);
});
test('stationsPassed in order, destination excluded', () => {
  const legs = planTravel(road, { track: 'main', s: 40 }, 'pnr');
  assert.deepEqual(stationsPassed(road, legs, 'pnr'), ['rtl', 'verif', 'syn']);
});
test('travelDuration clamps', () => { near(travelDuration(1), 0.6); near(travelDuration(18), 2); near(travelDuration(237), 4); });
test('sampleLegs starts and ends on the endpoints', () => {
  const legs = planTravel(road, { track: 'main', s: 40 }, 'syn');
  const a = sampleLegs(road, legs, 0), b = sampleLegs(road, legs, 1);
  near(a.x, -12.137); near(a.z, -20); near(b.x, -12); near(b.z, 8.5); near(legsLength(legs), 152.905 - 40);
});
test('stepFree is blocked by a footprint and by die bounds', () => {
  const r = [{ x0: 1, x1: 3, z0: -1, z1: 1 }];
  assert.ok(stepFree({ x: 0, z: 0 }, { x: 1, z: 0 }, 2, r, road.bounds).x <= 1 - PERSON_R + 1e-9);
  assert.ok(stepFree({ x: 39, z: 0 }, { x: 1, z: 0 }, 5, [], road.bounds).x <= 40 - PERSON_R + 1e-9);
});

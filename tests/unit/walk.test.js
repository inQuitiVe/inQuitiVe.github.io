import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planWalk, PERSON_R } from '../../site/src/lib/move.js';
import { walkProfile, WALK_PACE, KEY_PACE } from '../../site/src/lib/travel.js';

const bounds = { x0: -40, x1: 40, z0: -36, z1: 34 };
const box = { x0: -4, x1: 4, z0: -3, z1: 3 }, box2 = { x0: 8, x1: 14, z0: -6, z1: 6 };
// does the walk from a to b pass through a footprint, counting the walker's own radius?
const through = (a, b, r) => {
  const m = PERSON_R - 1e-6;
  for (let i = 0; i <= 400; i++) {
    const x = a.x + (b.x - a.x) * i / 400, z = a.z + (b.z - a.z) * i / 400;
    if (x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m) return true;
  }
  return false;
};
const legsOf = pts => pts.slice(1).map((p, i) => [pts[i], p]);
const lengthOf = pts => legsOf(pts).reduce((s, [a, b]) => s + Math.hypot(b.x - a.x, b.z - a.z), 0);

test('a clear walk is one straight leg', () => {
  const a = { x: -10, z: 10 }, b = { x: 10, z: 10 };
  assert.deepEqual(planWalk(a, b, [box], bounds), [a, b]);
});

test('a walk with a building in the way goes round it', () => {
  const a = { x: -10, z: 0 }, b = { x: 10, z: 0.5 }, path = planWalk(a, b, [box], bounds);
  assert.deepEqual([path[0], path.at(-1)], [a, b]);
  assert.ok(path.length >= 3, 'has a corner');
  for (const [p, q] of legsOf(path)) assert.equal(through(p, q, box), false);
  assert.ok(lengthOf(path) < 1.35 * Math.hypot(20, 0.5), `detour is short: ${lengthOf(path)}`);
});

test('a walk past two buildings clears both', () => {
  const a = { x: -10, z: 0 }, b = { x: 20, z: 0 }, path = planWalk(a, b, [box, box2], bounds);
  for (const [p, q] of legsOf(path)) for (const r of [box, box2]) assert.equal(through(p, q, r), false);
  assert.deepEqual(path.at(-1), b);
});

test('a click inside a footprint stops at its nearest edge', () => {
  const path = planWalk({ x: -10, z: 0 }, { x: 3, z: 0 }, [box], bounds), end = path.at(-1);
  assert.deepEqual(end, { x: 4 + PERSON_R, z: 0 });
  for (const [p, q] of legsOf(path)) assert.equal(through(p, q, box), false);
});

test('a click past the edge of the die stops inside it', () => {
  const end = planWalk({ x: 30, z: 0 }, { x: 50, z: 0 }, [], bounds).at(-1);
  assert.deepEqual(end, { x: 40 - PERSON_R, z: 0 });
});

test('a walk is never faster than walking pace, however far the click', () => {
  for (const dist of [2, 12, 60]) {
    const w = walkProfile(dist), n = 600;
    assert.equal(w.at(0), 0); assert.equal(w.at(1), 1);
    for (let i = 0; i < n; i++) {
      const speed = (w.at((i + 1) / n) - w.at(i / n)) * dist / (w.duration / n);
      assert.ok(speed >= 0 && speed <= WALK_PACE * 1.001, `${dist}: ${speed}`);
    }
  }
});

test('a walk starts and stops gently', () => {
  const w = walkProfile(60), early = w.at(0.1 / w.duration) * 60, late = (1 - w.at(1 - 0.1 / w.duration)) * 60;
  assert.ok(early < 0.1 * WALK_PACE * 0.3, `first tenth of a second: ${early}`);
  assert.ok(late < 0.1 * WALK_PACE * 0.3, `last tenth of a second: ${late}`);
  assert.ok(Math.abs(w.duration - (60 / WALK_PACE + 0.4)) < 1e-9);
});

test('the walker is brisk: a click crosses the die in a few seconds, and the keys are a little slower for control', () => {
  assert.ok(WALK_PACE >= 12 && WALK_PACE <= 16, `click-to-walk ${WALK_PACE}`);
  assert.ok(KEY_PACE >= 8 && KEY_PACE < WALK_PACE, `keys ${KEY_PACE}`);
});

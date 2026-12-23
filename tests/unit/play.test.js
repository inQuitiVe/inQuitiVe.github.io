import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KICK, tumble, landing, sway, flicker, SWAY_TIME, gullFlight, GULL_FLIGHT, idle, IDLE, spin, SPIN_TIME, rayHitsBall, stepNear } from '../../site/src/lib/play.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test('a kicked cart starts and ends upright in its lane, with its wafer on', () => {
  for (const t of [0, KICK.time, KICK.time + 1]) {
    const T = tumble(t);
    near(T.out, 0); near(T.y, 0); near(Math.sin(T.roll / 2), 0); assert.equal(T.wafer.on, true);
  }
  assert.equal(tumble(0).done, false); assert.equal(tumble(KICK.time).done, true);
});
test('it lands on its roof where it was sent, and its wafer lies flat beside it', () => {
  const T = tumble((KICK.settle + KICK.rest) / 2 + 0.8);   // late in the rest: the rocking has died away
  near(T.out, 1); near(Math.cos(T.roll), -1, 0.01);
  assert.ok(T.y < 0, 'a cart on its roof sits lower');
  assert.equal(T.wafer.on, false); near(T.wafer.out, 1); near(T.wafer.lift, 0); near(Math.sin(T.wafer.spin), 0);
});
test('it is in the air while it flies, and never under the ground', () => {
  assert.ok(tumble(KICK.fly / 2).y > 0.6);
  for (let t = 0; t <= KICK.time; t += 0.01) assert.ok(tumble(t).y >= -0.16, `y at ${t}`);
});
test('a kicked cart moves without a jump', () => {
  let was = tumble(0);
  for (let t = 0.01; t <= KICK.time + 0.1; t += 0.01) {
    const now = tumble(t);
    assert.ok(Math.abs(now.out - was.out) < 0.2, `out jumps at ${t.toFixed(2)}`);
    assert.ok(Math.abs(now.y - was.y) < 0.2, `y jumps at ${t.toFixed(2)}`);
    assert.ok(Math.abs(Math.sin((now.roll - was.roll) / 2)) < 0.2, `roll jumps at ${t.toFixed(2)}`);
    if (!now.wafer.on && !was.wafer.on) assert.ok(Math.abs(now.wafer.out - was.wafer.out) < 0.2, `wafer jumps at ${t.toFixed(2)}`);
    was = now;
  }
});
test('the wafer is back over the cart when it is drawn on it again', () => {
  const before = tumble(KICK.up + 0.29);
  assert.equal(before.wafer.on, false); assert.ok(before.wafer.out < 0.05);
  assert.equal(tumble(KICK.up + 0.3).wafer.on, true);
});

const bounds = { x0: -10, x1: 10, z0: -10, z1: 10 };
test('a kick over open ground goes the whole way', () => {
  const p = landing({ x: 0, z: 0 }, { x: 1, z: 0 }, 1.7, [], bounds);
  near(p.x, 1.7); near(p.z, 0);
});
test('a kick towards a building is shortened until it clears the plot', () => {
  const rects = [{ x0: 1.5, x1: 4, z0: -2, z1: 2 }];
  const p = landing({ x: 0, z: 0 }, { x: 1, z: 0 }, 1.7, rects, bounds);
  assert.ok(p.x < 1.5 - 0.5 + 1e-9 && p.x > 0, `landed at ${p.x}`);
  // right against the wall there is nowhere to send it: it stays where it is
  const q = landing({ x: 1.2, z: 0 }, { x: 1, z: 0 }, 1.7, rects, bounds);
  near(q.x, 1.2);
});
test('a kick at the edge of the die stays on it', () => {
  const p = landing({ x: 9, z: 0 }, { x: 1, z: 0 }, 1.7, [], bounds);
  assert.ok(p.x < 10 - 0.5 + 1e-9);
});

test('a bumped lamp post leans, swings both ways and is still again', () => {
  near(sway(0), 0); near(sway(SWAY_TIME), 0); near(sway(-1), 0); near(sway(99), 0);
  const swing = Array.from({ length: 250 }, (_, i) => sway(i / 100));
  assert.ok(Math.max(...swing) > 0.2 && Math.min(...swing) < -0.1);
  assert.ok(Math.abs(sway(SWAY_TIME - 0.01)) < 0.002, 'no visible snap back at the end');
});
test('its bulb stutters at first and then stays lit', () => {
  assert.equal(flicker(0), true); assert.equal(flicker(0.1), false); assert.equal(flicker(0.2), true);
  for (const t of [0.7, 1, 5, -1]) assert.equal(flicker(t), true);
});

test('the gull leaves its perch and comes back to it', () => {
  for (const t of [0, GULL_FLIGHT]) {
    const f = gullFlight(t);
    near(f.x, 0); near(f.y, 0); near(f.z, 0); near(f.w, 0); near(f.flap, 0); near(Math.sin(f.yaw / 2), 0, 1e-6);
  }
  assert.equal(gullFlight(0).done, false); assert.equal(gullFlight(GULL_FLIGHT).done, true);
});
test('in between it is up in the air, out to the side, and goes once round', () => {
  const mid = gullFlight(GULL_FLIGHT / 2);
  assert.ok(mid.y > 0.45); near(Math.hypot(mid.x, mid.z), 0.75, 0.01); near(mid.w, 1);
  let turned = 0, was = gullFlight(0.8);
  for (let t = 0.81; t <= GULL_FLIGHT - 0.9; t += 0.01) {
    const now = gullFlight(t), d = Math.atan2(now.x, now.z) - Math.atan2(was.x, was.z);
    turned += Math.atan2(Math.sin(d), Math.cos(d)); was = now;
  }
  assert.ok(turned > Math.PI, `it turns one way round: ${turned}`);
  let prev = gullFlight(0);
  for (let t = 0.01; t <= GULL_FLIGHT; t += 0.01) {
    const now = gullFlight(t);
    assert.ok(Math.hypot(now.x - prev.x, now.y - prev.y, now.z - prev.z) < 0.08, `jump at ${t.toFixed(2)}`);
    prev = now;
  }
});

test('standing still: nothing at first, a yawn that passes, then lying down for good', () => {
  assert.deepEqual(idle(0), { yawn: 0, down: 0 }); assert.deepEqual(idle(IDLE.yawn - 0.1), { yawn: 0, down: 0 });
  near(idle(IDLE.yawn + 1).yawn, 1); near(idle(IDLE.yawn + 2).yawn, 0);
  near(idle(IDLE.sleep).down, 0); near(idle(IDLE.sleep + 1.4).down, 1); near(idle(600).down, 1); near(idle(600).yawn, 0);
});

test('the kick turns the sea lion once round', () => { near(spin(0), 0); near(spin(SPIN_TIME), 2 * Math.PI); near(spin(9), 2 * Math.PI); });

test('a long step still finds what it passes on the way', () => {
  const a = { x: 0, z: 0 }, b = { x: 4, z: 0 };
  near(stepNear(a, b, { x: 2, z: 0.3 }), 0.3);        // beside the middle of the step, far from both of its ends
  near(stepNear(a, b, { x: -3, z: 0 }), 3);           // behind where it began
  near(stepNear(a, b, { x: 7, z: 4 }), 5);            // past where it ended
  near(stepNear(a, a, { x: 3, z: 4 }), 5);            // no step at all
});

test('a ray meets a ball in front of it, and not one beside or behind it', () => {
  const o = { x: 0, y: 0, z: 0 }, d = { x: 0, y: 0, z: 1 };
  near(rayHitsBall(o, d, { x: 0, y: 0, z: 5 }, 1), 4);
  near(rayHitsBall(o, d, { x: 0.99, y: 0, z: 5 }, 1), 5 - Math.sqrt(1 - 0.99 ** 2));
  assert.equal(rayHitsBall(o, d, { x: 1.01, y: 0, z: 5 }, 1), null);
  assert.equal(rayHitsBall(o, d, { x: 0, y: 0, z: -5 }, 1), null);
  assert.equal(rayHitsBall(o, d, { x: 0, y: 0, z: 0.5 }, 1), 0);   // from inside the ball
});

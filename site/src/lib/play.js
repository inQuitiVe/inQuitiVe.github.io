// The city's small reactions to the sea lion: a kicked cart, a bumped lamp post, a startled gull, a yawn and a nap.
// Each is a fixed motion: the time since it began goes in, a pose comes out. Pure; no three.js.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hop = u => 4 * u * (1 - u);   // up and down again over u = 0..1

// ---- a kicked cart ----
// reach: how near the walker's centre comes to the cart's before it is a kick. far: how far the cart is sent.
// fly: in the air. rest: lying wheels up until then. up: back on its wheels by then. time: back in its lane.
export const KICK = { reach: 1.05, far: 1.7, fly: 0.55, settle: 0.8, rest: 2.6, up: 3.2, time: 4.0 };
const ROOF = 3 * Math.PI;   // one and a half turns: it lands on its roof
// out: 0 in its lane, 1 where it lands. y: how high its middle is lifted (a cart on its roof sits a little lower).
// roll: about the level axis across the kick. wafer: `on` the cart, or out 0..1 towards where it lands, lifted and spun.
export function tumble(t) {
  const { fly, settle, rest, up, time } = KICK;
  let out = 1, y = 0, roll = ROOF;
  if (t <= 0) { out = 0; roll = 0; }
  else if (t < fly) { const u = t / fly; out = u * (2 - u); y = 0.9 * hop(u); roll = ROOF * u; }
  else if (t < settle) y = 0.12 * hop((t - fly) / (settle - fly));                                  // one small bounce
  else if (t < rest) roll = ROOF + 0.12 * Math.exp(-3 * (t - settle)) * Math.sin(9 * (t - settle)); // rocking to a stop
  else if (t < up) { const u = (t - rest) / (up - rest); y = 0.5 * hop(u); roll = ROOF + Math.PI * smooth(0, 1, u); }
  else { out = 1 - smooth(up, time, t); roll = 0; }
  y -= 0.15 * (1 - Math.cos(roll)) / 2;
  // the wafer leaves as the cart is struck, flies further, lies flat, and hops back on once the cart is upright
  const back = up - 0.2, W = { on: t < 0.02 || t >= up + 0.3, out: 1, lift: 0, spin: 0 };
  if (t < 0.7) { const u = clamp(t / 0.7, 0, 1); W.out = u * (2 - u); W.lift = 1.3 * hop(u); W.spin = 4 * Math.PI * u; }
  else if (t >= back) { const u = clamp((t - back) / 0.5, 0, 1); W.out = 1 - smooth(0, 1, u); W.lift = 0.7 * hop(u); W.spin = 2 * Math.PI * u; }
  return { out, y, roll, wafer: W, done: t >= time };
}

// Where something sent `far` from `from` along the unit direction `dir` comes down: as far as it can go without
// landing in a rect (grown by `margin`) or off the bounds. Beside a building it is not sent at all.
export function landing(from, dir, far, rects, bounds, margin = 0.5) {
  for (const k of [1, 0.65, 0.3]) {
    const p = { x: from.x + dir.x * far * k, z: from.z + dir.z * far * k };
    const onDie = p.x > bounds.x0 + margin && p.x < bounds.x1 - margin && p.z > bounds.z0 + margin && p.z < bounds.z1 - margin;
    if (onDie && !rects.some(r => p.x > r.x0 - margin && p.x < r.x1 + margin && p.z > r.z0 - margin && p.z < r.z1 + margin)) return p;
  }
  return { x: from.x, z: from.z };
}

// ---- a bumped lamp post: it leans the way it was pushed and swings to a stop; its bulb stutters at first ----
export const SWAY_TIME = 2.5;
export const sway = t => (t < 0 || t >= SWAY_TIME ? 0 : 0.34 * Math.exp(-2.4 * t) * Math.sin(11 * t));
export const flicker = t => t < 0 || t >= 0.7 || Math.floor(t / 0.09) % 2 === 0;

// ---- the startled gull: up off the head, once round it, and down again ----
export const GULL_FLIGHT = 3.2;
// x, y, z from its perch, in the head's own frame. yaw: which way it faces. w: 0 perched, 1 in full flight.
// flap: how far its spread wings are raised (down strokes are negative), beating.
export function gullFlight(t) {
  const T = GULL_FLIGHT, u = clamp(t, 0, T);
  const w = smooth(0, 0.45, u) * (1 - smooth(T - 0.5, T, u));
  const r = 0.75 * smooth(0.1, 0.7, u) * (1 - smooth(T - 0.8, T - 0.1, u));
  const a = 2 * Math.PI * smooth(0.15, T - 0.25, u) * 0.5 + 2 * Math.PI * clamp((u - 0.15) / (T - 0.4), 0, 1) * 0.5;   // round once, easing in and out a little
  return {
    x: r * Math.sin(a), y: 0.55 * w + 0.06 * w * Math.sin(u * 5), z: r * Math.cos(a),
    yaw: a + Math.PI / 2 * w, w, flap: w * (0.2 + 0.6 * Math.sin(u * 34)), done: t >= T,
  };
}

// ---- left standing: a yawn after a while, then lying down to sleep. `still` is how long it has stood ----
export const IDLE = { yawn: 8, sleep: 15 };
export const idle = still => ({
  yawn: smooth(IDLE.yawn, IDLE.yawn + 0.5, still) * (1 - smooth(IDLE.yawn + 1.4, IDLE.yawn + 2, still)),
  down: smooth(IDLE.sleep, IDLE.sleep + 1.4, still),
});

// ---- the kick itself: the sea lion whips once round, tail first ----
export const SPIN_TIME = 0.45;
export const spin = t => 2 * Math.PI * smooth(0, SPIN_TIME, t);

// How near the walk from a to b (one frame's step, flat on the ground) comes to the point p. A walker is moved in
// hops, a long one on a slow frame, so what it bumps is found along the hop and not only where it lands.
export function stepNear(a, b, p) {
  const dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz;
  const u = len2 ? clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / len2, 0, 1) : 0;
  return Math.hypot(p.x - (a.x + dx * u), p.z - (a.z + dz * u));
}

// How far along a ray (origin o, unit direction d) it first meets a ball (centre c, radius r), or null if it misses.
export function rayHitsBall(o, d, c, r) {
  const lx = c.x - o.x, ly = c.y - o.y, lz = c.z - o.z;
  const along = lx * d.x + ly * d.y + lz * d.z, off2 = lx * lx + ly * ly + lz * lz - along * along;
  if (off2 > r * r) return null;
  const half = Math.sqrt(r * r - off2), near = along - half;
  return near >= 0 ? near : along + half >= 0 ? 0 : null;
}

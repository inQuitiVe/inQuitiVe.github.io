// Plans a walk along the road to a station. Pure; consumes a Road from path.js.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export const travelDuration = dist => clamp(dist / 9, 0.6, 4);

// A walk over open ground (click-to-walk): up to walking pace over WALK_RAMP seconds, steady, then down again.
// It is never faster than WALK_PACE, however far away the click was. at(u) maps elapsed time (0..1) to distance (0..1).
export const WALK_PACE = 13, WALK_RAMP = 0.4;
// Walking with the keys is a little slower than a click-to-walk: it is steered step by step.
export const KEY_PACE = 8.5;
export function walkProfile(dist) {
  const duration = dist / WALK_PACE + WALK_RAMP, r = Math.min(0.5, WALK_RAMP / duration), k = 1 / (2 * r * (1 - r));
  const at = u => { const t = clamp(u, 0, 1); return t < r ? k * t * t : t > 1 - r ? 1 - k * (1 - t) ** 2 : (t - r / 2) / (1 - r); };
  return { duration, at };
}

export function planTravel(road, from, toStageId) {
  const target = road.stationAt[toStageId];
  const legs = [];
  let cur = from;
  if (from.track === 'free') {
    const n = road.tracks.map(track => ({ track, ...road[track].nearest(from.x, from.z) })).reduce((a, b) => (b.d < a.d ? b : a));
    legs.push({ track: 'free', from: { x: from.x, z: from.z }, to: road[n.track].pointAt(n.s) });
    cur = { track: n.track, s: n.s };
  }
  const leg = (track, s0, s1) => { if (Math.abs(s1 - s0) > 1e-9) legs.push({ track, s0, s1 }); };
  if (cur.track === target.track) leg(cur.track, cur.s, target.s);
  else {
    // a branch is left at its foot, and the next one entered at its foot, by way of the main road
    let s = cur.s;
    if (cur.track !== 'main') { leg(cur.track, cur.s, 0); s = road.join[cur.track]; }
    if (target.track === 'main') leg('main', s, target.s);
    else { leg('main', s, road.join[target.track]); leg(target.track, 0, target.s); }
  }
  return legs;
}

export function stationsPassed(road, legs, toStageId) {
  const out = [];
  for (const l of legs) {
    if (l.track === 'free') continue;
    const lo = Math.min(l.s0, l.s1), hi = Math.max(l.s0, l.s1);
    Object.entries(road.stationAt)
      .filter(([id, at]) => at.track === l.track && id !== toStageId && at.s > lo + 1e-6 && at.s < hi - 1e-6)
      .sort((a, b) => (l.s1 > l.s0 ? a[1].s - b[1].s : b[1].s - a[1].s))
      .forEach(([id]) => out.push(id));
  }
  return out;
}

const legLen = l => (l.track === 'free' ? Math.hypot(l.to.x - l.from.x, l.to.z - l.from.z) : Math.abs(l.s1 - l.s0));
export const legsLength = legs => legs.reduce((sum, l) => sum + legLen(l), 0);

// Position at eased progress t ∈ [0,1]; heading follows three.js rotation.y (facing +z at 0).
export function sampleLegs(road, legs, t, easing = ease) {
  const total = legsLength(legs);
  let rest = easing(clamp(t, 0, 1)) * total;
  for (let i = 0; i < legs.length; i++) {
    const l = legs[i], len = legLen(l);
    if (rest > len && i < legs.length - 1) { rest -= len; continue; }
    const u = len ? Math.min(rest, len) / len : 1;
    if (l.track === 'free') {
      const dx = l.to.x - l.from.x, dz = l.to.z - l.from.z;
      return { x: l.from.x + dx * u, z: l.from.z + dz * u, heading: Math.atan2(dx, dz), leg: i };
    }
    const s = l.s0 + (l.s1 - l.s0) * u, p = road[l.track].pointAt(s), tg = road[l.track].tangentAt(s), k = Math.sign(l.s1 - l.s0) || 1;
    return { x: p.x, z: p.z, heading: Math.atan2(tg.x * k, tg.z * k), leg: i };
  }
  return null;
}

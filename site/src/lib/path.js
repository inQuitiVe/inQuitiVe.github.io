// Road geometry in world units on the XZ plane. Pure math, no three.js.
// Arc-length parameter s; positive offsets lie to the right of travel, normal = (-t.z, t.x).
import { STATIONS, SPURS } from '../../data.js';

export const ROAD_HALF = 1.6;
export const LANE_FIRST = 2.4;
export const LANE_STEP = 0.55;
export const LANE_HALF = 0.175;
export const laneOffset = i => LANE_FIRST + i * LANE_STEP;

const line = (ax, az, bx, bz) => ({ type: 'line', ax, az, bx, bz, len: Math.hypot(bx - ax, bz - az) });
const arc = (cx, cz, r, a0, a1) => ({ type: 'arc', cx, cz, r, a0, a1, len: r * Math.abs(a1 - a0) });

function segPoint(g, t) {
  if (g.type === 'line') return { x: g.ax + (g.bx - g.ax) * t, z: g.az + (g.bz - g.az) * t };
  const a = g.a0 + (g.a1 - g.a0) * t;
  return { x: g.cx + g.r * Math.cos(a), z: g.cz + g.r * Math.sin(a) };
}

function segTangent(g, t) {
  if (g.type === 'line') return { x: (g.bx - g.ax) / g.len, z: (g.bz - g.az) / g.len };
  const a = g.a0 + (g.a1 - g.a0) * t, k = Math.sign(g.a1 - g.a0);
  return { x: -Math.sin(a) * k, z: Math.cos(a) * k };
}

// Closest point on one segment: returns { t, d }.
function segNearest(g, x, z) {
  if (g.type === 'line') {
    const dx = g.bx - g.ax, dz = g.bz - g.az;
    const t = Math.min(1, Math.max(0, ((x - g.ax) * dx + (z - g.az) * dz) / (g.len * g.len)));
    const p = segPoint(g, t);
    return { t, d: Math.hypot(x - p.x, z - p.z) };
  }
  const sweep = Math.abs(g.a1 - g.a0), k = Math.sign(g.a1 - g.a0);
  const raw = Math.atan2(z - g.cz, x - g.cx);
  const d = (((k * (raw - g.a0)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  if (d <= sweep) return { t: d / sweep, d: Math.abs(Math.hypot(x - g.cx, z - g.cz) - g.r) };
  const ends = [0, 1].map(t => { const p = segPoint(g, t); return { t, d: Math.hypot(x - p.x, z - p.z) }; });
  return ends[0].d <= ends[1].d ? ends[0] : ends[1];
}

function createTrack(segs) {
  const starts = [];
  let length = 0;
  for (const g of segs) { starts.push(length); length += g.len; }
  const locate = s => {
    const c = Math.min(Math.max(s, 0), length);
    let i = segs.length - 1;
    while (i > 0 && starts[i] > c) i--;
    return [segs[i], (c - starts[i]) / segs[i].len];
  };
  return {
    length,
    pointAt: s => segPoint(...locate(s)),
    tangentAt: s => segTangent(...locate(s)),
    nearest(x, z) {
      let best = { s: 0, d: Infinity };
      segs.forEach((g, i) => { const n = segNearest(g, x, z); if (n.d < best.d) best = { s: starts[i] + n.t * g.len, d: n.d }; });
      return best;
    },
  };
}

export function offsetPoint(track, s, off) {
  const p = track.pointAt(s), t = track.tangentAt(s);
  return { x: p.x - t.z * off, z: p.z + t.x * off };
}

export function createRoad() {
  const main = createTrack([
    line(-40, -20, 22, -20),
    arc(22, -9, 11, -Math.PI / 2, Math.PI / 2),
    line(22, 2, -22, 2),
    arc(-22, 13, 11, -Math.PI / 2, -3 * Math.PI / 2),
    line(-22, 24, 40, 24),
  ]);
  const stationAt = {};
  for (const st of STATIONS) stationAt[st.id] = { track: 'main', s: main.nearest(...st.pos).s };
  // each branch is a track of its own, named after its stop: straight from the main road to the stop.
  // join[id] is where it leaves the main road.
  const road = { main, tracks: ['main'], join: {}, stationAt, bounds: { x0: -40, x1: 40, z0: -36, z1: 34 } };
  for (const sp of SPURS) {
    const j = main.nearest(...sp.pos), from = main.pointAt(j.s);
    road[sp.id] = createTrack([line(from.x, from.z, ...sp.pos)]);
    road.tracks.push(sp.id);
    road.join[sp.id] = j.s;
    stationAt[sp.id] = { track: sp.id, s: road[sp.id].length };
  }
  return road;
}

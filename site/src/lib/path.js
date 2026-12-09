// Road geometry in world units on the XZ plane. Pure math, no three.js.
// Arc-length parameter s; positive offsets lie to the right of travel, normal = (-t.z, t.x).
import { START, STATIONS, SPURS } from '../../data.js';

export const ROAD_HALF = 1.6;
export const LANE_FIRST = 2.4;
// seven lanes fit on the right of the road, laneOffset(0) to laneOffset(6); the buildings stand clear of the seventh
export const LANE_STEP = 2.75 / 6;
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

// The flow runs along three rows, joined by a U-turn at the right end of the first and at the left end of the second.
// The stages stand two, two and three to a row, each branch beside the stage it leaves, so no row carries the map.
// The rows are not evenly spaced: a second-row building stands past the lanes of its road, so that row needs more
// ground behind it for its sign than the third does.
// The walk does not begin on the first row: it starts on the open ground left of the second (the start station),
// heads east, and winds north into the first row. LEAD: where it starts, the two bends' radii, and the x of the
// stretch between them.
const ROW = [-20, 8.5, 27.5], TURN = [22, -22], EDGE = 40;
const LEAD = { x0: -39, z: -3, r1: 4, north: -30, r2: 5 };
const BOUNDS = { x0: -EDGE, x1: EDGE, z0: ROW[0] - 14, z1: ROW[2] + 8 };

export function createRoad() {
  const [z1, z2, z3] = ROW, [right, left] = TURN;
  const main = createTrack([
    line(LEAD.x0, LEAD.z, LEAD.north - LEAD.r1, LEAD.z),
    arc(LEAD.north - LEAD.r1, LEAD.z - LEAD.r1, LEAD.r1, Math.PI / 2, 0),
    line(LEAD.north, LEAD.z - LEAD.r1, LEAD.north, z1 + LEAD.r2),
    arc(LEAD.north + LEAD.r2, z1 + LEAD.r2, LEAD.r2, Math.PI, 3 * Math.PI / 2),
    line(LEAD.north + LEAD.r2, z1, right, z1),
    arc(right, (z1 + z2) / 2, (z2 - z1) / 2, -Math.PI / 2, Math.PI / 2),
    line(right, z2, left, z2),
    arc(left, (z2 + z3) / 2, (z3 - z2) / 2, -Math.PI / 2, -3 * Math.PI / 2),
    line(left, z3, EDGE, z3),
  ]);
  const stationAt = {};
  for (const st of [START, ...STATIONS]) stationAt[st.id] = { track: 'main', s: main.nearest(...st.pos).s };
  // each branch is a track of its own, named after its stop: straight from the main road to the stop.
  // join[id] is where it leaves the main road.
  // lead: how far along the main road the lead-in runs before the first row begins
  const road = { main, tracks: ['main'], join: {}, stationAt, bounds: { ...BOUNDS }, lead: main.nearest(LEAD.north + LEAD.r2, z1).s };
  for (const sp of SPURS) {
    const j = main.nearest(...sp.pos), from = main.pointAt(j.s);
    road[sp.id] = createTrack([line(from.x, from.z, ...sp.pos)]);
    road.tracks.push(sp.id);
    road.join[sp.id] = j.s;
    stationAt[sp.id] = { track: sp.id, s: road[sp.id].length };
  }
  return road;
}

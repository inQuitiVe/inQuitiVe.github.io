// The die as a floorplan: where its blocks lie, and where the bond wires go. Pure math.
// A block is a rectangle of standard cells (rows of them, between the rails the silicon draws) or a memory macro
// (one flat-roofed slab). Blocks lie on the silicon's own grid, keep off the roads, the lanes and the ground round
// the stations' plots, and are all low: the stations are the only buildings.
import { ROAD_HALF, laneOffset, LANE_HALF } from './path.js';

export const VIEW_SLOPE = 0.8;   // ground hidden behind a block, per unit of its height (the steepest camera is 52° up)
export const PACKAGE = 6.5;      // how far the package reaches out past the die's edge
const FINGER = 3.6;              // a bond wire lands this far outside the die
const LANES = laneOffset(6) + LANE_HALF;
// The grid drawn on the silicon (world/die.js): a strap every PITCH_X, the first half a pitch in from the west edge,
// and a rail every PITCH_Z, the first half a pitch in from the south edge. A cell row lies between two rails.
export const PITCH_X = 2.4, PITCH_Z = 1.2;
export const INSET_X = 0.2, INSET_Z = 0.1;   // a block stops this short of the straps and rails that bound it
const EDGE = 4.4, PLOT = 2.6, WALK = 1.1;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// How far a point is from a track, and whether it lies on the track's right (where the lanes run).
export function roadSide(track, x, z) {
  const n = track.nearest(x, z), p = track.pointAt(n.s), t = track.tangentAt(n.s);
  return { d: n.d, right: (x - p.x) * -t.z + (z - p.z) * t.x > 0 };
}
// Clear ground left around a point once the road and its lanes are taken off: negative on them.
const room = (road, x, z) => Math.min(...road.tracks.map(t => { const n = roadSide(road[t], x, z); return n.d - (n.right ? LANES + 0.3 : ROAD_HALF + 0.4); }));

export function cityBlocks(road, plots, { seed = 11, max = 30 } = {}) {
  const { x0, x1, z0, z1 } = road.bounds, rnd = rng(seed), out = [];
  const strap = i => x0 + PITCH_X / 2 + i * PITCH_X, rail = j => z1 - PITCH_Z / 2 - j * PITCH_Z;
  for (let tries = 0; out.length < max && tries < 20000; tries++) {
    // a block is cols straps wide and rows rows deep, and fills the ground between the lines that bound it
    const cols = 2 + Math.floor(rnd() * 2), rows = 2 + Math.floor(rnd() * 3), pick = rnd();
    const i = Math.floor(rnd() * ((x1 - x0) / PITCH_X - cols)), j = Math.floor(rnd() * ((z1 - z0) / PITCH_Z - rows));
    const a = { x0: strap(i) + INSET_X, x1: strap(i + cols) - INSET_X, z0: rail(j + rows) + INSET_Z, z1: rail(j) - INSET_Z };
    if (a.x0 < x0 + EDGE || a.x1 > x1 - EDGE || a.z0 < z0 + EDGE || a.z1 > z1 - EDGE) continue;
    if (plots.some(p => a.x0 < p.x1 + PLOT && p.x0 < a.x1 + PLOT && a.z0 < p.z1 + PLOT && p.z0 < a.z1 + PLOT)) continue;
    if (out.some(b => i < b.i + b.cols && b.i < i + cols && j < b.j + b.rows && b.j < j + rows)) continue;
    const w = a.x1 - a.x0, d = a.z1 - a.z0, xs = [], zs = [];
    for (let k = 0, n = Math.ceil(w / 0.4); k <= n; k++) xs.push(a.x0 + w * k / n);
    for (let k = 0, n = Math.ceil(d / 0.4); k <= n; k++) zs.push(a.z0 + d * k / n);
    if (xs.some(px => zs.some(pz => room(road, px, pz) < WALK))) continue;
    const kind = pick < 0.3 ? 'macro' : 'cells';
    out.push({ x: (a.x0 + a.x1) / 2, z: (a.z0 + a.z1) / 2, w, d, h: kind === 'macro' ? 0.3 : 0.2, kind, cols, rows, i, j });
  }
  return out;
}

// One wire per pad: from the pad straight out over the nearest edge to a finger on the package, arching on the way.
export function bondWires(bounds, pads) {
  const { x0, x1, z0, z1 } = bounds;
  return pads.map(([x, z], i) => {
    const [, to] = [[x - x0, { x: x0 - FINGER, z }], [x1 - x, { x: x1 + FINGER, z }], [z - z0, { x, z: z0 - FINGER }], [z1 - z, { x, z: z1 + FINGER }]].sort((a, b) => a[0] - b[0])[0];
    return { from: { x, z }, to, peak: 1.0 + (i % 3) * 0.12 };
  });
}

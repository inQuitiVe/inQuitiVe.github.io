// The die as a city: where its blocks stand and how tall they may be, and where the bond wires go. Pure math.
// A block is a rectangle of standard cells (low rows of small boxes), a memory macro (one flat-roofed slab) or an
// IP tower. Blocks keep off the roads, the lanes and the stations' plots, and none is tall enough to hide a road
// or a lane from the camera, which looks north and down.
import { ROAD_HALF, laneOffset, LANE_HALF } from './path.js';

export const VIEW_SLOPE = 0.8;   // ground hidden behind a block, per unit of its height (the steepest camera is 52° up)
export const PACKAGE = 6.5;      // how far the package reaches out past the die's edge
const FINGER = 3.6;              // a bond wire lands this far outside the die
const LANES = laneOffset(5) + LANE_HALF;
const EDGE = 4.4, GAP = 0.7, PLOT = 1.5, WALK = 0.6;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// How far a point is from a track, and whether it lies on the track's right (where the lanes run).
export function roadSide(track, x, z) {
  const n = track.nearest(x, z), p = track.pointAt(n.s), t = track.tangentAt(n.s);
  return { d: n.d, right: (x - p.x) * -t.z + (z - p.z) * t.x > 0 };
}
// Clear ground left around a point once the road and its lanes are taken off: negative on them.
const room = (road, x, z) => Math.min(...road.tracks.map(t => { const n = roadSide(road[t], x, z); return n.d - (n.right ? LANES + 0.3 : ROAD_HALF + 0.4); }));

export function cityBlocks(road, plots, { seed = 11, max = 96 } = {}) {
  const { x0, x1, z0, z1 } = road.bounds, rnd = rng(seed), out = [];
  // the big blocks first, then small ones in what is left between them
  for (let tries = 0; out.length < max && tries < 16000; tries++) {
    const small = tries >= 7000, w = small ? 1.9 + rnd() * 1.7 : 2.6 + rnd() * 4.2, d = small ? 1.7 + rnd() * 1.3 : 2.2 + rnd() * 3.2, pick = rnd(), tall = rnd();
    const x = x0 + EDGE + w / 2 + rnd() * (x1 - x0 - 2 * EDGE - w), z = z0 + EDGE + d / 2 + rnd() * (z1 - z0 - 2 * EDGE - d);
    const a = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 };
    if (plots.some(p => a.x0 < p.x1 + PLOT && p.x0 < a.x1 + PLOT && a.z0 < p.z1 + PLOT && p.z0 < a.z1 + PLOT)) continue;
    if (out.some(b => Math.abs(b.x - x) < (b.w + w) / 2 + GAP && Math.abs(b.z - z) < (b.d + d) / 2 + GAP)) continue;
    const xs = [], zs = [];
    for (let i = 0, n = Math.ceil(w / 0.4); i <= n; i++) xs.push(a.x0 + w * i / n);
    for (let i = 0, n = Math.ceil(d / 0.4); i <= n; i++) zs.push(a.z0 + d * i / n);
    if (xs.some(px => zs.some(pz => room(road, px, pz) < WALK))) continue;
    // how far north of the block the ground may be hidden before a road or a lane is
    let free = 3.2;
    for (const px of xs) for (let n = 0.1; n < free; n += 0.1) if (room(road, px, a.z0 - n) < 0.15) { free = n; break; }
    const cap = Math.min((free - 0.1) / VIEW_SLOPE, z > z1 - 9 ? 0.45 : 9);   // the foreground stays low
    const kind = cap >= 1.4 && pick < 0.22 ? 'tower' : pick < 0.48 ? 'macro' : 'cells';
    const h = Math.min(cap, kind === 'tower' ? 1.4 + tall * 1.1 : kind === 'macro' ? 0.45 + tall * 0.5 : 0.28 + tall * 0.34);
    out.push({ x, z, w, d, h, kind, tone: Math.floor(rnd() * 5) });
  }
  return out;
}

// The cells of a cell block: rows running east-west, each a run of small boxes of different widths and heights.
export function blockCells(b) {
  const rnd = rng(Math.round(b.x * 131 + b.z * 977) + 7), out = [], inset = 0.16, depth = 0.6, pitch = 0.82;
  const rows = Math.max(1, Math.floor((b.d - 2 * inset + pitch - depth) / pitch)), zA = b.z - ((rows - 1) * pitch) / 2;
  for (let r = 0; r < rows; r++) {
    let x = b.x - b.w / 2 + inset;
    const end = b.x + b.w / 2 - inset;
    while (end - x > 0.3) {
      const w = Math.min(end - x, 0.34 + rnd() * 0.8);
      out.push({ x: x + w / 2, z: zA + r * pitch, w, d: depth, h: b.h * (0.45 + rnd() * 0.55) });
      x += w + 0.09;
    }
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

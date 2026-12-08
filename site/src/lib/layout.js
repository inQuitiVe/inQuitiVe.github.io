// Where each station's building sits: always on the far side of the road from the camera (north, -z), so a
// building never hides the walker. That is the left of travel on rows 1 and 3, and the right of travel (past
// the lanes) on row 2. A branch's bench stands past the end of its spur; every branch runs north for the same reason.
import { ROAD_HALF, laneOffset, LANE_HALF } from './path.js';

const GAP = { left: ROAD_HALF + 0.6, right: laneOffset(5) + LANE_HALF + 0.6, end: 0.6 };

export const LAYOUT = {
  start: { side: 'left', w: 5, d: 4 },
  arch: { side: 'left', w: 9, d: 7 },
  rtl: { side: 'left', w: 6, d: 8 },
  verif: { side: 'right', w: 8, d: 6 },
  syn: { side: 'right', w: 9, d: 6 },
  pnr: { side: 'left', w: 9, d: 7 },
  signoff: { side: 'left', w: 7, d: 7 },
  tapeout: { side: 'left', w: 9, d: 7 },
  auto: { side: 'end', w: 7, d: 5 },
  bist: { side: 'end', w: 7, d: 5 },
  fpga: { side: 'end', w: 6, d: 5 },
};

// Unit vector from the road towards the building.
export function outward(side, t) {
  if (side === 'left') return { x: t.z, z: -t.x };
  if (side === 'right') return { x: -t.z, z: t.x };
  return { x: t.x, z: t.z };
}

// Building base in world space. Stations all sit on straight, axis-aligned road, so the rect is axis-aligned.
export function footprintRect(road, id) {
  const { side, w, d } = LAYOUT[id];
  const at = road.stationAt[id], track = road[at.track];
  const p = track.pointAt(at.s), t = track.tangentAt(at.s);
  const out = outward(side, t);
  const dist = GAP[side] + d / 2;
  const c = { x: p.x + out.x * dist, z: p.z + out.z * dist };
  const alongX = Math.abs(t.x) > Math.abs(t.z);
  const [hx, hz] = side !== 'end' ? (alongX ? [w / 2, d / 2] : [d / 2, w / 2]) : (alongX ? [d / 2, w / 2] : [w / 2, d / 2]);
  return { x0: c.x - hx, x1: c.x + hx, z0: c.z - hz, z1: c.z + hz };
}


// Local frame for a station's model: origin at the near edge of the footprint, local -z away from the road,
// local +x the right hand of someone on the road facing the building. rotY is a three.js rotation about +y.
export function stationFrame(road, id) {
  const { side } = LAYOUT[id];
  const at = road.stationAt[id], track = road[at.track];
  const p = track.pointAt(at.s), out = outward(side, track.tangentAt(at.s));
  return {
    x: p.x + out.x * GAP[side], z: p.z + out.z * GAP[side],
    rotY: Math.atan2(-out.x, -out.z), roadZ: GAP[side],
  };
}

// Same mapping as group.position = (x, 0, z), group.rotation.y = rotY.
export function toWorld(f, lx, lz) {
  const c = Math.cos(f.rotY), s = Math.sin(f.rotY);
  return { x: f.x + lx * c + lz * s, z: f.z - lx * s + lz * c };
}

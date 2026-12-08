// Where each station's building sits: on the left of travel (lanes run on the right), or past the end of the spur.
import { ROAD_HALF } from './path.js';

const GAP = ROAD_HALF + 0.6;

export const LAYOUT = {
  arch: { side: 'left', w: 9, d: 7 },
  rtl: { side: 'left', w: 6, d: 8 },
  verif: { side: 'left', w: 8, d: 6 },
  syn: { side: 'left', w: 9, d: 6 },
  pnr: { side: 'left', w: 9, d: 7 },
  signoff: { side: 'left', w: 7, d: 7 },
  tapeout: { side: 'left', w: 9, d: 7 },
  fpga: { side: 'end', w: 6, d: 5 },
};

// Building base in world space. Stations all sit on straight, axis-aligned road, so the rect is axis-aligned.
export function footprintRect(road, id) {
  const { side, w, d } = LAYOUT[id];
  const at = road.stationAt[id], track = road[at.track];
  const p = track.pointAt(at.s), t = track.tangentAt(at.s);
  const out = side === 'left' ? { x: t.z, z: -t.x } : { x: t.x, z: t.z };
  const dist = side === 'left' ? GAP + d / 2 : 0.6 + d / 2;
  const c = { x: p.x + out.x * dist, z: p.z + out.z * dist };
  const alongX = Math.abs(t.x) > Math.abs(t.z);
  const [hx, hz] = side === 'left' ? (alongX ? [w / 2, d / 2] : [d / 2, w / 2]) : (alongX ? [d / 2, w / 2] : [w / 2, d / 2]);
  return { x0: c.x - hx, x1: c.x + hx, z0: c.z - hz, z1: c.z + hz };
}


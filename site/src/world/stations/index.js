// Builds each station's model and stands it beside its stop on the road.
import { stationFrame } from '../../lib/layout.js';
import * as arch from './arch.js';
import * as rtl from './rtl.js';
import * as verif from './verif.js';
import * as syn from './syn.js';
import * as pnr from './pnr.js';
import * as signoff from './signoff.js';
import * as tapeout from './tapeout.js';
import * as fpga from './fpga.js';

const BUILDERS = { arch, rtl, verif, syn, pnr, signoff, tapeout, fpga };

export function placeStations(road, kit, reducedMotion) {
  const out = {};
  for (const [id, mod] of Object.entries(BUILDERS)) {
    const f = stationFrame(road, id);
    const h = mod.build(kit, { roadZ: f.roadZ });
    h.group.position.set(f.x, 0, f.z);
    h.group.rotation.y = f.rotY;
    h.group.userData.stageId = id;
    if (reducedMotion) h.playDemo = () => { h.reset(); return Promise.resolve(); };
    out[id] = h;
  }
  return out;
}

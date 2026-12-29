// Builds each station's model and stands it beside its stop on the road.
import { stationFrame, LAYOUT } from '../../lib/layout.js';
import { stageById } from '../../lib/content.js';
import { stationPaint } from '../../lib/paint.js';
import { plotEdge, plotLeads, plotSilk, gold } from './parts.js';
import * as start from './start.js';
import * as arch from './arch.js';
import * as rtl from './rtl.js';
import * as verif from './verif.js';
import * as syn from './syn.js';
import * as pnr from './pnr.js';
import * as signoff from './signoff.js';
import * as tapeout from './tapeout.js';
import * as fpga from './fpga.js';
import * as auto from './auto.js';
import * as bist from './bist.js';

const BUILDERS = { start, arch, rtl, verif, syn, pnr, signoff, tapeout, auto, bist, fpga };

// Every station is painted from its own stage colour (lib/paint.js): near-white walls, a greyed trim, a strong roof
// and a pale lot.
function themed(kit, id) {
  return { ...kit, P: { ...kit.P, ...stationPaint(stageById(id).color) } };
}

export function placeStations(road, kit, reducedMotion) {
  const out = {};
  for (const [id, mod] of Object.entries(BUILDERS)) {
    const f = stationFrame(road, id);
    const h = mod.build(themed(kit, id), { roadZ: f.roadZ });
    // every lot is finished the same way: a gold line inlaid round it and gold leads along its edges, like a package,
    // and the white outline a board prints round the place a part goes
    const { w, d } = LAYOUT[id];
    h.group.add(gold(kit, [...plotEdge(kit, w, d, kit.P.pad), ...plotLeads(kit, w, d)]));
    const silk = kit.fuse(plotSilk(kit, w, d), kit.mat(0xeef3ec)); silk.castShadow = false; h.group.add(silk);
    h.group.position.set(f.x, 0, f.z);
    h.group.rotation.y = f.rotY;
    h.group.userData.stageId = id;
    if (reducedMotion) h.playDemo = () => { h.reset(); return Promise.resolve(); };
    out[id] = h;
  }
  return out;
}

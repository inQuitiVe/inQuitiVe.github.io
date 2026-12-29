// ⑤ Place & Route: a platform under a gantry crane, laid out as the thought bubble's layout (LAYOUT in lib/thought.js):
// two rows of cells with their power rails, the six cells, an M1 trunk for each net in the channel between the rows
// and M2 risers from it to the pins, a via wherever the metal changes layer, and a ring of pads round it all. Demo:
// the crane sets the last cell down, M1 then M2 grow, and the vias come up.
import { stageById, toolsAt } from '../../lib/content.js';
import { LAYOUT, METAL } from '../../lib/thought.js';
import { createDemo } from './demo.js';
import { plot, pedestal, ownMat, fuse, tint, signPlate, trim, seg, ease, traces, gold, PLOT_Y } from './parts.js';

const W = 9, D = 7;
const K = 0.0165, MID = { x: 199, y: 152 };   // world units to one of the layout's, and the layout's middle
const LAST = 'ff';                            // the cell the crane brings

export function build(kit) {
  const { THREE, P, box, at, mat } = kit;
  const stage = stageById('pnr'), A = kit.hex(stage.color), M1 = kit.hex(METAL.M1), M2 = kit.hex(METAL.M2), L = LAYOUT;
  const g = new THREE.Group(), y0 = PLOT_Y, still = [plot(kit, W, D)];

  // the platform and its ring of pads
  const cx = -0.7, cz = -3.9, pw = 7.2, pd = 4.6, top = y0 + 0.3;
  const X = x => cx + (x - MID.x) * K, Z = y => cz + (y - MID.y) * K;
  still.push(at(box(pw, 0.3, pd, P.bld), cx, y0 + 0.15, cz));
  const skirt = trim(kit, pw, pd, y0 + 0.08); skirt.position.x = cx; skirt.position.z = cz; still.push(skirt);
  const pads = [], pad = (x, z) => pads.push(at(box(0.3, 0.05, 0.3, P.pad, 0.02), x, top + 0.025, z));   // metal, with the lot's gold
  for (const s of [-1, 1]) {
    for (let i = -5; i <= 5; i++) pad(cx + i * 0.58, cz + s * (pd / 2 - 0.27));
    for (let i = -2; i <= 2; i++) pad(cx + s * (pw / 2 - 0.27), cz + i * 0.58);
  }

  // the two rows, each with a power rail along both edges
  const SW = L.span[1] - L.span[0], SX = (L.span[0] + L.span[1]) / 2;
  for (const r of L.rows) {
    still.push(at(box((SW + 8) * K, 0.03, r.h * K, P.bld2, 0), X(SX), top + 0.015, Z(r.y + r.h / 2)));
    for (const y of [r.y + L.rail / 2, r.y + r.h - L.rail / 2]) still.push(at(box(SW * K, 0.04, L.rail * K, tint(M1, 0.45), 0), X(SX), top + 0.035, Z(y)));
  }

  // the cells, each with its pins on top; the crane's one is built about its own middle so that it can be carried
  const CH = 0.32, cellTop = top + CH;
  const cellParts = (c, ox = 0, oz = 0) => {
    const r = L.rows[c.row];
    return [at(box(c.w * K - 0.03, CH, (r.h - 2 * L.rail) * K - 0.03, P.metal, 0.03), X(c.x + c.w / 2) - ox, top + CH / 2, Z(r.y + r.h / 2) - oz),
      ...Object.values(c.pins).map(x => at(box(0.17, 0.03, 0.17, M1, 0), X(x) - ox, cellTop + 0.012, Z(r.pin) - oz))];
  };
  const last = L.cells.find(c => c.id === LAST), lr = L.rows[last.row];
  const tgt = { x: X(last.x + last.w / 2), z: Z(lr.y + lr.h / 2) };
  for (const c of L.cells) if (c !== last) still.push(...cellParts(c));
  // the filler: a blank of the row's own colour, lower than a cell
  for (const f of L.fill) { const r = L.rows[f.row]; still.push(at(box(f.w * K - 0.03, CH * 0.6, (r.h - 2 * L.rail) * K - 0.03, P.bld2, 0.03), X(f.x + f.w / 2), top + CH * 0.3, Z(r.y + r.h / 2))); }
  const block = fuse(kit, cellParts(last, tgt.x, tgt.z)); g.add(block);

  // the metal, a net at a time: its M1 trunk grows from one end, its M2 risers grow out of the trunk to the pins,
  // and its vias come up from below
  const yM1 = cellTop + 0.16, yM2 = yM1 + 0.2, WW = 0.075, WH = 0.05;
  const routes = L.routes.map(r => {
    const t = r.segs.find(s => s.layer === 'M1'), len = (t.x1 - t.x0) * K;
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(len, WH, WW).translate(len / 2, 0, 0), mat(M1));
    trunk.castShadow = true; g.add(at(trunk, X(t.x0), yM1, Z(t.y0)));
    const risers = fuse(kit, r.segs.filter(s => s.layer === 'M2').map(s => at(box(WW, WH, Math.abs(s.y1 - s.y0) * K + WW, M2, 0), X(s.x0), 0, ((s.y0 + s.y1) / 2 - t.y0) * K)));
    g.add(at(risers, 0, yM2, Z(t.y0)));
    const posts = fuse(kit, r.vias.map(v => {
      const low = L.rows.some(w => w.pin === v.y) ? cellTop : yM1, h = yM2 + WH / 2 + 0.02 - low;   // from a pin, or from the trunk
      return at(box(0.11, h, 0.11, P.ink, 0), X(v.x), low - cellTop + h / 2, Z(v.y));
    }));
    g.add(at(posts, 0, cellTop, 0));
    return { r, trunk, risers, posts, m1: true, m2: true, up: true };
  });

  // the gantry crane, over the row the last cell goes in
  const beamY = top + 4.3, bz = tgt.z, park = cx + 3.0, cable = ownMat(kit, P.dark);
  for (const dx of [-3.75, 3.75]) {
    still.push(at(box(0.4, beamY - y0, 0.4, P.bld2), cx + dx, y0 + (beamY - y0) / 2, bz));
    still.push(at(box(0.8, 0.12, 1.2, P.bld2, 0.03), cx + dx, y0 + 0.06, bz));
  }
  still.push(at(box(7.9, 0.6, 0.55, P.bld2), cx, beamY, bz));
  g.add(at(signPlate(kit, stage.short, A), cx - 2.3, beamY, bz + 0.275 + 0.09));
  // what ties it into the die: two buses of traces from the platform's front out towards the road
  const bus = (i, x) => [[x + i * 0.16, cz + pd / 2 + 0.12], [x + i * 0.16, -0.75]];
  g.add(gold(kit, [...pads, ...traces(kit, [0, 1, 2].flatMap(i => [bus(i, cx - 1.9), bus(i, cx + 1.1)]))]));
  g.add(fuse(kit, still));
  const trolley = box(0.9, 0.45, 0.9, P.bld); g.add(trolley);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), cable); g.add(rope);
  const hook = box(0.5, 0.16, 0.5, P.dark, 0.03); g.add(hook);
  const hookTopY = beamY - 0.75;

  g.add(pedestal(kit, A, toolsAt('pnr').length, 3.75, -0.85));

  let placed = true;
  const pose = u => {
    // the trolley goes over the cell's place, lowers it, lets go, and returns to where it parks
    const go = ease(seg(u, 0, 0.14)), back = ease(seg(u, 0.4, 0.6));
    const tx = park + (tgt.x - park) * go + (park - tgt.x) * back;
    const down = ease(seg(u, 0.14, 0.32)), up = ease(seg(u, 0.32, 0.42));
    const hung = hookTopY - 0.2, carried = u < 0.32;        // hung: where the cell's top is while it hangs under the beam
    const cellY = carried ? hung + (cellTop - hung) * down : cellTop;
    placed = !carried;
    block.position.set(carried ? tx : tgt.x, cellY - cellTop, tgt.z);
    const hookY = carried ? cellY + 0.1 : cellTop + 0.1 + (hookTopY - cellTop - 0.1) * up;
    trolley.position.set(tx, beamY - 0.52, tgt.z);
    hook.position.set(tx, hookY, tgt.z);
    const ropeTop = beamY - 0.74, ropeLen = Math.max(ropeTop - hookY, 0.01);
    rope.scale.y = ropeLen; rope.position.set(tx, hookY + ropeLen / 2, tgt.z);
    routes.forEach((o, i) => {
      const a = ease(seg(u, 0.42 + 0.015 * i, 0.56 + 0.015 * i)), b = ease(seg(u, 0.6 + 0.015 * i, 0.72 + 0.015 * i)), c = seg(u, 0.84 + 0.008 * i, 0.9 + 0.008 * i);
      o.trunk.visible = a > 0; o.trunk.scale.x = Math.max(a, 0.001); o.m1 = a >= 1;
      o.risers.visible = b > 0; o.risers.scale.z = Math.max(b, 0.001); o.m2 = b >= 1;
      o.posts.visible = c > 0; o.posts.scale.y = Math.max(c, 0.001); o.up = c >= 1;
    });
  };
  const demo = createDemo(pose);
  // what stands on the platform: cells set down, wire segments fully grown, vias up
  const state = () => ({
    cells: L.cells.length - (placed ? 0 : 1),
    segs: routes.reduce((n, o) => n + (o.m1 ? 1 : 0) + (o.m2 ? o.r.segs.length - 1 : 0), 0),
    vias: routes.reduce((n, o) => n + (o.up ? o.r.vias.length : 0), 0),
  });
  return { group: g, height: beamY + 0.5, playDemo: demo.playDemo, update: demo.update, reset: demo.reset, state };
}

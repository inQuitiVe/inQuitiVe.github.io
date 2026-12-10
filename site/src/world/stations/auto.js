// Automation-tools branch: a generator. One description of the unit goes in with a parameter, W; the knob on the
// console sets it, and the same block comes out in each width (lib/thought.js, GEN) with a volume to match.
// Demo: the knob turns to 8, 16 and 32, and the three blocks grow on the table one after another.
import { stageById } from '../../lib/content.js';
import { GEN } from '../../lib/thought.js';
import { createDemo } from './demo.js';
import { plot, tint, fuse, screen, signPlate, trim, seg, ease, traces, leads, fins, gold, put, PLOT_Y } from './parts.js';

const W = 7, D = 5;
const SIDE = 0.62;                    // of the smallest block; twice the width is twice the volume
const AT = [-0.9, 0, 0.9];            // where the knob points for each width

export function build(kit) {
  const { THREE, P, box, at, mat } = kit;
  const A = kit.hex(stageById('auto').color);
  const g = new THREE.Group(), y0 = PLOT_Y, still = [plot(kit, W, D)];
  const band = (w, d, y, x, z) => { const t = trim(kit, w, d, y); t.position.x = x; t.position.z = z; return t; };

  // the walker stands in the middle, so the console is on the right and what it makes is set out to the left
  const cx = 2.05, cz = -2.7, cw = 2.5, ch = 1.0, cd = 1.5, front = cz + cd / 2;
  still.push(at(box(cw, ch, cd, P.bld), cx, y0 + ch / 2, cz), band(cw, cd, y0 + 0.1, cx, cz));
  // the back of it stands up, with the display and the name
  const rh = 2.3, rd = 0.5, rz = cz - cd / 2 + rd / 2, rf = rz + rd / 2, top = y0 + ch + rh;
  still.push(at(box(cw, rh, rd, P.bld), cx, y0 + ch + rh / 2, rz), band(cw, rd, top - 0.1, cx, rz));
  still.push(at(box(cw + 0.26, 0.16, rd + 0.3, P.roof, 0.04), cx, top + 0.08, rz));
  const dy = y0 + ch + 1.0;   // clear of the sloping panel in front of it
  still.push(at(box(2.06, 0.96, 0.08, P.dark, 0.04), cx, dy, rf + 0.03));
  const displays = GEN.map(n => {
    const d = screen(kit, 1.9, 0.8, (c, w, h) => {
      c.fillStyle = '#2f3336'; c.fillRect(0, 0, w, h);
      c.fillStyle = P.paper; c.textBaseline = 'middle';
      c.globalAlpha = 0.6; c.font = '500 44px "IBM Plex Mono", monospace'; c.fillText('mac #(W)', 26, 44); c.globalAlpha = 1;
      c.font = '600 104px "IBM Plex Mono", monospace'; c.fillText(`W = ${n}`, 26, h - 70);
    });
    g.add(at(d, cx, dy, rf + 0.075)); return d;
  });
  g.add(at(signPlate(kit, 'AUTO', A), cx, top - 0.52, rf + 0.07));

  // the sloping panel, the knob on it and a mark for each width
  const slope = 0.45, lean = new THREE.Euler(slope, 0, 0), pc = new THREE.Vector3(cx, y0 + ch + 0.3, front - 0.55);
  const onPanel = (m, x, y, z) => { m.position.set(x, y, z).applyEuler(lean).add(pc); m.rotation.x = slope; return m; };
  still.push(onPanel(box(cw - 0.2, 0.08, 1.0, P.bld2, 0.03), 0, 0, 0), at(box(cw - 0.2, 0.5, 0.2, P.bld2, 0.03), cx, y0 + ch + 0.25, front - 1.0));
  const kx = -0.55;
  for (const a of AT) still.push(onPanel(box(0.09, 0.03, 0.09, P.dark, 0), kx + Math.sin(a) * 0.42, 0.055, -Math.cos(a) * 0.42));
  [0.25, 0.55, 0.85].forEach((x, i) => still.push(onPanel(box(0.2, 0.08, 0.2, tint(A, 0.1 + i * 0.25), 0.03), x, 0.08, 0.05)));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.16, 28), mat(tint(A, 0.1)));
  const knob = fuse(kit, [at(cap, 0, 0.08, 0), at(box(0.07, 0.05, 0.26, P.paper, 0), 0, 0.175, -0.12)]);
  const dial = new THREE.Group(); dial.add(knob); onPanel(dial, kx, 0.04, 0); g.add(dial);

  // the table, and the same block in three widths on it
  const tx = -1.55, tz = -2.6, tw = 3.5, td = 1.5, tt = y0 + 0.8;
  still.push(at(box(tw, 0.14, td, P.bld2, 0.04), tx, tt - 0.07, tz));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) still.push(at(box(0.16, tt - 0.14 - y0, 0.16, P.bld, 0.03), tx + sx * (tw / 2 - 0.2), y0 + (tt - 0.14 - y0) / 2, tz + sz * (td / 2 - 0.2)));
  still.push(at(box(tw, 0.36, 0.06, P.bld, 0.02), tx, tt - 0.32, tz + td / 2 - 0.03));
  still.push(at(box(0.06, 0.5, 0.8, P.dark, 0), cx - cw / 2 - 0.01, y0 + 0.66, tz), at(box(cx - cw / 2 - (tx + tw / 2) + 0.1, 0.08, 0.8, P.metal, 0.02), (cx - cw / 2 + tx + tw / 2) / 2, tt - 0.05, tz));
  let cursor = tx - tw / 2 + 0.25;
  const blocks = GEN.map((n, i) => {
    const side = SIDE * Math.cbrt(n / GEN[0]), x = cursor + side / 2; cursor += side + 0.3;
    const m = box(side, side, side, tint(A, 0.36 - i * 0.16), 0.06); g.add(m);
    return { m, n, side, x, made: false };
  });
  g.add(at(screen(kit, tw, 0.3, (c, w, h) => {
    c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
    c.fillStyle = P.ink; c.font = '600 56px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const b of blocks) c.fillText(String(b.n), (b.x - (tx - tw / 2)) / tw * w, h / 2 + 4);
  }), tx, tt - 0.32, tz + td / 2 + 0.005));
  // what ties it into the die: a heat sink on top of the console's back, leads at its foot, and a bus of traces
  // from the console round to the table's legs
  still.push(...put(fins(kit, 1.9, 0.5, 0.22, 10), cx, top + 0.16, rz));
  const bus = (i, pts) => pts.map(([x, z, dx = 0, dz = 0]) => [x + dx * i * 0.16, z + dz * i * 0.16]);
  g.add(gold(kit, [
    ...put(leads(kit, 2.2, 7), cx, y0, front),
    ...traces(kit, [0, 1, 2].flatMap(i => [
      bus(i, [[cx - 0.6, front + 0.3, 1, 0], [cx - 0.6, -1.0, 1, -1], [tx + 1.2, -1.0, 0, -1]]),
    ])),
  ]));
  g.add(fuse(kit, still));

  let shown = GEN.length - 1;
  const START = [0.12, 0.43, 0.76];
  const pose = u => {
    const turn = u < 0.33 ? [AT[2], AT[0], seg(u, 0, 0.1)] : u < 0.66 ? [AT[0], AT[1], seg(u, 0.33, 0.41)] : [AT[1], AT[2], seg(u, 0.66, 0.74)];
    knob.rotation.y = -(turn[0] + (turn[1] - turn[0]) * ease(turn[2]));
    shown = u >= 0.74 ? 2 : u >= 0.41 ? 1 : u >= 0.1 ? 0 : 2;   // the display follows the knob once it has come to rest
    displays.forEach((d, i) => { d.visible = i === shown; });
    blocks.forEach((b, i) => {
      const k = ease(seg(u, START[i], START[i] + 0.2));
      b.made = k >= 1; b.m.visible = k > 0.02;
      b.m.scale.setScalar(Math.max(k, 0.02)); b.m.position.set(b.x, tt + b.side * k / 2, tz);
    });
  };
  const demo = createDemo(pose);
  // what stands on the table and what the display says: the tests compare it with GEN
  const state = () => ({ variants: blocks.filter(b => b.made).map(b => b.n), shown: GEN[shown] });
  return { group: g, height: top + 0.3, playDemo: demo.playDemo, update: demo.update, reset: demo.reset, state };
}

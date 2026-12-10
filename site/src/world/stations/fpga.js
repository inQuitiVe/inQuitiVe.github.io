// FPGA branch: a dev board propped up on a workbench, large enough to read. It runs the multiply-accumulate unit:
// its five lamps show acc in binary, and a small display says the number. Demo: acc steps through the simulation's
// values (lib/thought.js) and stops at the last one.
import { stageById } from '../../lib/content.js';
import { wave } from '../../lib/thought.js';
import { createDemo } from './demo.js';
import { plot, fuse, screen, signPlate, traces, gold, seg, PLOT_Y } from './parts.js';

const W = 6, D = 5;
const BITS = 5;
const STEPS = [0, ...wave().map(c => c.acc)];   // acc before the first edge, then after each one
export const bitsOf = v => [...v.toString(2).padStart(BITS, '0')].map(Number);

export function build(kit) {
  const { THREE, P, box, at, mat } = kit;
  const A = kit.hex(stageById('fpga').color);
  const g = new THREE.Group(), y0 = PLOT_Y, still = [plot(kit, W, D)];

  // the bench
  const bx = 0.3, bz = -2.3, bw = 4.8, bd = 1.7, bt = y0 + 0.9;
  still.push(at(box(bw, 0.12, bd, P.bld, 0.03), bx, bt, bz), at(box(bw - 0.3, 0.06, bd - 0.3, P.bld2, 0.02), bx, y0 + 0.3, bz));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) still.push(at(box(0.12, bt - y0, 0.12, P.bld2, 0.02), bx + sx * (bw / 2 - 0.15), y0 + (bt - y0) / 2, bz + sz * (bd / 2 - 0.15)));
  still.push(at(box(bw, 0.3, 0.06, P.bld, 0.02), bx, bt - 0.2, bz + bd / 2 - 0.03));
  // a bench power supply with two knobs, and its lead to the board
  const sx = bx - 1.85, top = bt + 0.06;
  still.push(at(box(0.9, 0.66, 0.75, P.bld2, 0.04), sx, top + 0.33, bz), at(box(0.6, 0.2, 0.04, P.dark, 0.02), sx, top + 0.46, bz + 0.38));
  for (const dx of [-0.2, 0.2]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), mat(P.dark)); k.rotation.x = Math.PI / 2; still.push(at(k, sx + dx, top + 0.18, bz + 0.4)); }
  still.push(at(box(0.5, 0.05, 0.05, P.dark, 0), sx + 0.7, top + 0.03, bz + 0.55), at(box(0.05, 0.05, 0.25, P.dark, 0), sx + 0.45, top + 0.03, bz + 0.45));
  // two props behind the board
  const lean = 0.5, bwid = 3.4, bh = 2.3, cx = bx + 0.55, foot = [top + 0.03, bz + 0.45];
  for (const s of [-1, 1]) still.push(at(box(0.12, 1.45, 0.12, P.bld2, 0.02), cx + s * 1.2, top + 0.72, bz - 0.5));
  g.add(fuse(kit, still));

  // the board, in its own frame: x to the right, y up the board, z out of its face
  const board = new THREE.Group(), PCB = 0x2b6e47, parts = [box(bwid, bh, 0.08, PCB, 0.04)];
  const on = (m, x, y, z = 0.04) => { m.geometry.computeBoundingBox(); return at(m, x, y, z - m.geometry.boundingBox.min.z); };   // standing on the board's face
  for (const s of [-1, 1]) for (const t of [-1, 1]) parts.push(on(box(0.16, 0.16, 0.02, P.pad, 0.07), s * (bwid / 2 - 0.2), t * (bh / 2 - 0.2)));   // mounting holes
  const fx = -0.8, fy = 0.15;
  for (let i = 0; i < 7; i++) parts.push(on(box(1.3, 0.05, 0.02, 0xc9cfd4, 0), fx, fy - 0.42 + i * 0.14), on(box(0.05, 1.3, 0.02, 0xc9cfd4, 0), fx - 0.42 + i * 0.14, fy));   // the chip's pins
  parts.push(on(box(1.05, 1.05, 0.1, 0x1d2226, 0.03), fx, fy), on(box(0.7, 0.7, 0.03, 0x5c6066, 0.02), fx, fy, 0.14));
  for (let i = 0; i < 9; i++) parts.push(on(box(0.1, 0.24, 0.07, P.pad, 0.01), 0.15 + i * 0.17, -0.82));                     // the header
  parts.push(on(box(1.75, 0.5, 0.05, P.dark, 0.03), 0.84, -0.18));                                                          // the display's frame
  parts.push(on(box(0.34, 0.34, 0.24, P.dark, 0.03), -1.4, -0.8), on(box(0.36, 0.22, 0.16, P.metal, 0.02), -1.42, 0.85));   // power in, USB
  for (const x of [-0.75, -0.45]) parts.push(on(box(0.2, 0.2, 0.06, P.metal, 0.03), x, -0.85), on(box(0.1, 0.1, 0.1, P.dark, 0.02), x, -0.85));
  // the board's own traces: chip to the lamps, chip to the header
  const TR = 0x3f8a5e, tr = (w, h, x, y) => parts.push(on(box(w, h, 0.012, TR, 0), x, y));
  for (let i = 0; i < BITS; i++) { tr(0.035, 0.28 + i * 0.05, 0.12 + i * 0.36, 0.42 - i * 0.025); tr(0.12 + i * 0.36 + 0.2, 0.035, (0.12 + i * 0.36 - 0.2) / 2, 0.28 - i * 0.05); }
  for (let i = 0; i < 4; i++) tr(0.035, 0.5, 0.15 + i * 0.34, -0.58);
  board.add(fuse(kit, parts));
  const ON = new THREE.Color(0xf7d154), OFF = new THREE.Color(0x1c4631);
  const leds = Array.from({ length: BITS }, (_, i) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 20), new THREE.MeshBasicMaterial({ color: OFF, toneMapped: false })); m.rotation.x = Math.PI / 2;
    board.add(at(m, 0.12 + i * 0.36, 0.7, 0.08)); return m;
  });
  const shows = [...new Set(STEPS)].map(v => {
    const d = screen(kit, 1.6, 0.38, (c, w, h) => {
      c.fillStyle = '#2f3336'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#eef3ee'; c.font = '600 62px "IBM Plex Mono", monospace'; c.textBaseline = 'middle'; c.fillText(`acc = ${v}`, 26, h / 2 + 4);
    });
    board.add(at(d, 0.84, -0.18, 0.095)); return { v, d };
  });
  const name = signPlate(kit, 'FPGA', A); board.add(at(name, -0.6, bh / 2 + 0.36, 0.02));
  for (const s of [-1, 1]) board.add(at(box(0.07, 0.2, 0.07, P.bld2, 0.02), -0.6 + s * 0.7, bh / 2 + 0.06, -0.02));
  board.rotation.x = -lean;
  board.position.set(cx, foot[0] + (bh / 2) * Math.cos(lean), foot[1] - (bh / 2) * Math.sin(lean));
  g.add(board);
  // what ties it into the die: a bus of traces from each front leg of the bench out towards the spur
  const bus = (i, x, s) => [[x + s * i * 0.16, bz + bd / 2 + 0.1], [x + s * i * 0.16, -0.7]];
  g.add(gold(kit, traces(kit, [0, 1, 2].flatMap(i => [bus(i, bx - bw / 2 + 0.3, 1), bus(i, bx + bw / 2 - 0.3, -1)]))));

  let acc = STEPS.at(-1);
  const pose = u => {
    acc = u >= 1 ? STEPS.at(-1) : STEPS[Math.min(STEPS.length - 1, Math.floor(seg(u, 0.05, 0.85) * STEPS.length))];
    bitsOf(acc).forEach((b, i) => leds[i].material.color.copy(b ? ON : OFF));
    for (const s of shows) s.d.visible = s.v === acc;
  };
  const demo = createDemo(pose);
  const state = () => ({ acc, leds: bitsOf(acc) });
  return { group: g, height: y0 + 3.9, playDemo: demo.playDemo, update: demo.update, reset: demo.reset, state };
}

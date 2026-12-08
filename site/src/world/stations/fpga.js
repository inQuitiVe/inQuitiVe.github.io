// FPGA branch: a dev board on a workbench. Demo: the board's LEDs run a blink pattern.
import { stageById } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, ownMat, tint, fuse, PLOT_Y } from './parts.js';

const W = 6, D = 5;
const REST = [1, 0, 1, 1, 0, 1, 0, 1];

export function build(kit) {
  const { THREE, P, box, at, mat } = kit;
  const A = kit.hex(stageById('fpga').color);
  const g = new THREE.Group();
  const still = [plot(kit, W, D)];
  const y0 = PLOT_Y;

  // the bench sits right of the stop, so the walker never hides the board; a pegboard frames it
  const bx = 1.0, bz = -1.35, bw = 3.8, bd = 1.6, bt = y0 + 0.95;
  still.push(at(box(bw, 0.12, bd, P.bld, 0.03), bx, bt, bz));
  still.push(at(box(bw - 0.3, 0.06, bd - 0.3, P.bld2, 0.02), bx, y0 + 0.3, bz));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) still.push(at(box(0.1, 0.9, 0.1, P.bld2, 0.02), bx + sx * (bw / 2 - 0.15), y0 + 0.45, bz + sz * (bd / 2 - 0.15)));
  still.push(at(box(4.2, 2.3, 0.12, P.bld, 0.03), bx, y0 + 1.6, bz - bd / 2 - 0.25));

  // the board: green PCB, the FPGA, headers, a row of LEDs along the near edge
  const top = bt + 0.06;
  still.push(at(box(2.3, 0.06, 1.3, 0x2b6e47, 0.02), bx + 0.25, top + 0.03, bz));
  still.push(at(box(0.6, 0.09, 0.6, P.dark, 0.02), bx + 0.1, top + 0.1, bz - 0.12));
  still.push(at(box(0.4, 0.02, 0.4, 0x5c6066, 0), bx + 0.1, top + 0.155, bz - 0.12));
  still.push(at(box(1.6, 0.1, 0.08, P.dark, 0), bx + 0.25, top + 0.1, bz - 0.55));
  still.push(at(box(0.25, 0.12, 0.2, P.metal, 0.02), bx - 0.8, top + 0.1, bz + 0.2));
  const off = new THREE.Color(0x45494e), on = new THREE.Color(tint(A, 0.35));
  const leds = REST.map((_, i) => {
    const m = ownMat(kit, 0x45494e, { emissive: A, emissiveIntensity: 0 });
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.07, 0.13), m), bx - 0.55 + i * 0.22, top + 0.09, bz + 0.48));
    return m;
  });

  // a bench power supply with two knobs
  still.push(at(box(0.95, 0.62, 0.75, P.bld2), bx - 1.35, bt + 0.37, bz - 0.2));
  for (const dx of [-0.2, 0.2]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12), mat(P.dark)); k.rotation.x = Math.PI / 2; still.push(at(k, bx - 1.35 + dx, bt + 0.35, bz + 0.19)); }
  g.add(fuse(kit, still)); // everything that never moves is one mesh

  const light = (m, lit) => { m.color.copy(lit ? on : off); m.emissiveIntensity = lit ? 0.9 : 0; };
  const pose = u => {
    if (u >= 1) { leds.forEach((m, i) => light(m, REST[i])); return; }
    const step = Math.floor(u * 22);
    if (u < 0.5) { const p = step % 14, idx = p < 8 ? p : 14 - p; leds.forEach((m, i) => light(m, i === idx)); }
    else leds.forEach((m, i) => light(m, (step >> (i % 4)) & 1 ^ (i >= 4 ? 1 : 0)));
  };
  const demo = createDemo(pose);
  return { group: g, height: y0 + 2.8, playDemo: demo.playDemo, update: demo.update, reset: demo.reset };
}

// BIST branch: a wall of memory cells beside a small test controller. Demo: the self-test marches through the
// cells one by one, finds a faulty cell, and swaps in a spare.
import { stageById } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, ownMat, tint, fuse, PLOT_Y } from './parts.js';

const W = 7, D = 5;
const COLS = 4, ROWS = 5, N = COLS * ROWS, BAD = 13;

export function build(kit) {
  const { THREE, P, box, at } = kit;
  const A = kit.hex(stageById('bist').color);
  const g = new THREE.Group();
  const y0 = PLOT_Y;

  // the walker stands in the middle, so the memory rack is on the right and the test controller on the left
  const rx = 2.4, rz = -2.3, rw = 2.1, rh = 3.0;
  const still = [plot(kit, W, D)];
  still.push(at(box(rw, rh, 0.34, P.bld, 0.05), rx, y0 + 0.3 + rh / 2, rz));
  still.push(at(box(rw + 0.3, 0.3, 0.8, P.bld2, 0.04), rx, y0 + 0.15, rz));
  still.push(at(box(rw + 0.2, 0.16, 0.5, P.roof, 0.04), rx, y0 + 0.3 + rh + 0.08, rz));
  const bx = -2.1, bz = -1.7, bt = y0 + 0.8;
  still.push(at(box(1.9, 0.12, 1.1, P.bld, 0.03), bx, bt, bz));
  for (const sx of [-1, 1]) still.push(at(box(0.12, bt - y0, 0.9, P.bld2, 0.02), bx + sx * 0.8, y0 + (bt - y0) / 2, bz));
  still.push(at(box(1.0, 0.34, 0.7, P.dark, 0.04), bx - 0.2, bt + 0.23, bz));                 // the BIST controller
  still.push(at(box(0.56, 0.03, 0.36, tint(A, 0.2), 0), bx - 0.2, bt + 0.415, bz));
  for (const dz of [-0.14, 0, 0.14]) still.push(at(box(2.5, 0.06, 0.06, P.metal, 0), 0, y0 + 0.05, rz + 0.2 + dz)); // its cables to the rack
  g.add(fuse(kit, still));

  // the cells: one instanced mesh, coloured cell by cell
  const cw = 0.38, ch = 0.42, gap = 0.1, x0 = rx - ((COLS - 1) * (cw + gap)) / 2, yTop = y0 + 0.3 + rh - 0.42;
  const cells = new THREE.InstancedMesh(new THREE.BoxGeometry(cw, ch, 0.08), new THREE.MeshBasicMaterial({ toneMapped: false }), N);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) cells.setMatrixAt(i, m4.makeTranslation(x0 + (i % COLS) * (cw + gap), yTop - Math.floor(i / COLS) * (ch + gap), rz + 0.19));
  g.add(cells);
  const lamp = ownMat(kit, 0x45494e, { emissive: 0x3fbf7f, emissiveIntensity: 0 });
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.24), lamp), bx + 0.6, bt + 0.14, bz + 0.1));

  const IDLE = new THREE.Color(0xc9cfd6), NOW = new THREE.Color(0xe4c06b), OK = new THREE.Color(0x72b88d),
    FAIL = new THREE.Color(P.bad), SPARE = new THREE.Color(tint(A, 0.15)), OFF = new THREE.Color(0x45494e);
  // the march runs row by row, turning at each end like a test pattern stepping through addresses
  const order = i => { const r = Math.floor(i / COLS), c = i % COLS; return r * COLS + (r % 2 ? COLS - 1 - c : c); };
  const pose = u => {
    const done = u >= 1, head = done ? N : Math.floor((u / 0.78) * N);
    for (let i = 0; i < N; i++) {
      const k = order(i);
      let c = k < head ? OK : k === head ? NOW : IDLE;
      if (i === BAD && k < head) c = u < 0.88 ? FAIL : SPARE;
      cells.setColorAt(i, c);
    }
    cells.instanceColor.needsUpdate = true;
    const pass = u >= 0.88;
    lamp.color.copy(pass ? OK : OFF); lamp.emissiveIntensity = pass ? 0.9 : 0;
  };
  const demo = createDemo(pose);
  return { group: g, height: y0 + 0.3 + rh + 0.2, playDemo: demo.playDemo, update: demo.update, reset: demo.reset };
}

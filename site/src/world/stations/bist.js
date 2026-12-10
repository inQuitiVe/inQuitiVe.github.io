// BIST branch: a wall of memory cells with a spare column beside it, and a small test controller. It shows the
// march test the thought bubble draws (lib/thought.js): the pointer steps up through the addresses, "read 0,
// write 1"; the cells behind it hold 1, the ones ahead still hold 0. Demo: the pointer runs the whole array, one
// cell fails, and the spare column takes the place of the column that cell is in.
import { stageById } from '../../lib/content.js';
import { MARCH, march } from '../../lib/thought.js';
import { createDemo } from './demo.js';
import { plot, ownMat, tint, fuse, screen, signPlate, trim, traces, leads, fins, gold, put, shade, seg, PLOT_Y } from './parts.js';

const W = 7, D = 5;
const COLS = 8, N = MARCH.cells, ROWS = N / COLS, BAD_COL = MARCH.bad % COLS;

export function build(kit) {
  const { THREE, P, box, at } = kit;
  const A = kit.hex(stageById('bist').color);
  const g = new THREE.Group(), y0 = PLOT_Y, still = [plot(kit, W, D)];
  const band = (w, d, y, x, z) => { const t = trim(kit, w, d, y); t.position.x = x; t.position.z = z; return t; };

  // the memory: a panel on a plinth, tall enough to be read over the walker
  const rx = 0.75, rz = -3.3, rw = 4.9, rh = 2.3, base = 0.85, rd = 0.36, face = rz + rd / 2, bot = y0 + base, topY = bot + rh;
  still.push(at(box(rw + 0.3, base, 1.0, P.bld, 0.05), rx, y0 + base / 2, rz), band(rw + 0.3, 1.0, y0 + 0.1, rx, rz), band(rw + 0.3, 1.0, bot - 0.1, rx, rz));
  still.push(at(box(rw, rh, rd, P.bld, 0.05), rx, bot + rh / 2, rz), at(box(rw + 0.26, 0.18, rd + 0.3, P.roof, 0.04), rx, topY + 0.09, rz));
  for (let i = 0; i < 5; i++) still.push(at(box(1.2, 0.05, 0.03, P.bld2, 0), rx + 1.5, y0 + 0.28 + i * 0.11, rz + 0.51));   // vents in the plinth
  still.push(...put(fins(kit, 2.0, 0.34, 0.2, 11), rx - 1.1, topY + 0.18, rz));
  const pitch = 0.48, cs = 0.4, x0 = rx - rw / 2 + 0.42, yTop = topY - 0.42, spareX = x0 + COLS * pitch + 0.22;
  const cellAt = i => [x0 + (i % COLS) * pitch, yTop - Math.floor(i / COLS) * pitch];
  // the main array and the spare column each sit in a frame of their own
  still.push(at(box(COLS * pitch + 0.12, ROWS * pitch + 0.12, 0.05, P.bld2, 0.03), x0 + (COLS - 1) * pitch / 2, yTop - (ROWS - 1) * pitch / 2, face + 0.01));
  still.push(at(box(pitch + 0.12, ROWS * pitch + 0.12, 0.05, shade(A, 0.15), 0.03), spareX, yTop - (ROWS - 1) * pitch / 2, face + 0.01));
  g.add(at(signPlate(kit, 'BIST', A), rx, topY + 0.18 + 0.36, face + 0.05));
  for (const s of [-1, 1]) still.push(at(box(0.07, 0.2, 0.07, P.bld2, 0.02), rx + s * 0.7, topY + 0.24, face));

  // the test controller, on a desk to the left
  const bx = -2.45, bz = -1.6, bt = y0 + 0.8;
  still.push(at(box(1.7, 0.12, 1.1, P.bld, 0.03), bx, bt, bz));
  for (const sx of [-1, 1]) still.push(at(box(0.12, bt - y0, 0.9, P.bld2, 0.02), bx + sx * 0.72, y0 + (bt - y0) / 2, bz));
  still.push(at(box(1.3, 0.7, 0.6, P.dark, 0.05), bx, bt + 0.41, bz - 0.1));
  g.add(fuse(kit, still));
  g.add(at(screen(kit, 1.1, 0.4, (c, w, h) => {   // what the march does at each address: going up, read 0 then write 1
    c.fillStyle = '#2f3336'; c.fillRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = P.paper; c.lineWidth = 5; c.lineJoin = 'miter';
    for (const x of [34, 46]) { c.beginPath(); c.moveTo(x, h - 22); c.lineTo(x, 42); c.stroke(); }
    c.beginPath(); c.moveTo(22, 46); c.lineTo(40, 24); c.lineTo(58, 46); c.stroke();
    c.font = '600 50px "IBM Plex Mono", monospace'; c.textBaseline = 'middle'; c.fillText('(r0,w1)', 76, h / 2 + 3);
  }), bx, bt + 0.5, bz + 0.205));
  const lamp = ownMat(kit, 0x45494e, { emissive: 0x3fbf7f, emissiveIntensity: 0 });
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.05), lamp), bx + 0.45, bt + 0.18, bz + 0.21));
  // what ties it into the die: leads at the plinth's foot, and a bus of traces from the controller to the memory
  const bus = (i, pts) => pts.map(([x, z, dx = 0, dz = 0]) => [x + dx * i * 0.16, z + dz * i * 0.16]);
  g.add(gold(kit, [
    ...put(leads(kit, 4.6, 15), rx, y0, rz + 0.5),
    ...traces(kit, [0, 1, 2].flatMap(i => [bus(i, [[bx + 1.0, bz - 0.1, 0, 1], [rx - 1.9, bz - 0.1, 1, 1], [rx - 1.9, rz + 0.85, 1, 0]])])),
  ]));

  // the cells: one instanced mesh, the main array first and the spare column after it, coloured cell by cell
  const cells = new THREE.InstancedMesh(new THREE.BoxGeometry(cs, cs, 0.08), new THREE.MeshBasicMaterial({ toneMapped: false }), N + ROWS);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < N; i++) cells.setMatrixAt(i, m4.makeTranslation(...cellAt(i), face + 0.07));
  for (let r = 0; r < ROWS; r++) cells.setMatrixAt(N + r, m4.makeTranslation(spareX, yTop - r * pitch, face + 0.07));
  g.add(cells);
  // the pointer: a frame round the address being tested
  const bar = (w, h, x, y) => at(box(w, h, 0.04, P.ink, 0), x, y, 0), o = cs / 2 + 0.035;
  const ptrMesh = kit.fuse([bar(cs + 0.14, 0.05, 0, o), bar(cs + 0.14, 0.05, 0, -o), bar(0.05, cs + 0.14, o, 0), bar(0.05, cs + 0.14, -o, 0)], new THREE.MeshBasicMaterial({ color: kit.hex(P.ink), toneMapped: false }));
  ptrMesh.castShadow = false; g.add(ptrMesh);

  const C = { 0: new THREE.Color(0xd9dde1), 1: new THREE.Color(A), bad: new THREE.Color(P.bad), out: new THREE.Color(0x9aa0a6), failed: new THREE.Color(shade(P.bad, 0.35)), idle: new THREE.Color(tint(A, 0.72)) };
  const OK = new THREE.Color(0x72b88d), OFF = new THREE.Color(0x45494e);
  let ptr = N, replaced = true;
  const pose = u => {
    ptr = u >= 1 ? N : Math.floor(seg(u, 0.04, 0.76) * N);
    replaced = u >= 0.86;
    march(N, ptr, MARCH.bad).forEach((c, i) => cells.setColorAt(i, replaced && i % COLS === BAD_COL ? (i === MARCH.bad ? C.failed : C.out) : C[c]));
    for (let r = 0; r < ROWS; r++) cells.setColorAt(N + r, replaced ? C[1] : C.idle);
    cells.instanceColor.needsUpdate = true;
    ptrMesh.visible = ptr < N;
    if (ptr < N) ptrMesh.position.set(...cellAt(ptr), face + 0.12);
    lamp.color.copy(replaced ? OK : OFF); lamp.emissiveIntensity = replaced ? 0.9 : 0;
  };
  const demo = createDemo(pose);
  // each cell as the wall shows it; a cell of the column that was swapped out reads 'out', the one that failed 'bad'
  const state = () => ({ ptr, cells: march(N, ptr, MARCH.bad).map((c, i) => (replaced && i % COLS === BAD_COL && i !== MARCH.bad ? 'out' : c)), spare: replaced ? BAD_COL : null, pass: replaced });
  return { group: g, height: topY + 0.85, playDemo: demo.playDemo, update: demo.update, reset: demo.reset, state };
}

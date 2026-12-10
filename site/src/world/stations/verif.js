// ③ Verification: a test lab with a waveform wall, and a scanner gate over the belt in front of it. The wall shows
// the multiply-accumulate unit's own waveform (lib/thought.js). Demo: the four test vectors ride the belt through
// the gate, one is caught (red, the wall marks the beat that is wrong), it is fixed and all four pass.
import { stageById } from '../../lib/content.js';
import { wave } from '../../lib/thought.js';
import { createDemo } from './demo.js';
import { plot, ownMat, fuse, signPlate, trim, traces, leads, fins, gold, put, seg, ease, PLOT_Y } from './parts.js';

const W = 8, D = 6;
export const CAUGHT = 1;   // the vector that is caught, and the beat of the waveform that is wrong
// What the wall shows in each state: 'bad' has one beat of acc one less than it should be, 'fixed' is the simulation.
export function waveRows(state) {
  const w = wave();
  return { en: w.map(c => c.en), ab: w.map(c => `${c.a}·${c.b}`), acc: w.map((c, i) => (state === 'bad' && i === CAUGHT ? c.acc - 1 : c.acc)) };
}

const GATE_X = -0.4, STEP = 0.65;
const N = wave().length;
// each vector: where it starts, where it waits while one is caught in the gate, where it rests
const VEC = Array.from({ length: N }, (_, i) => [GATE_X - 0.8 - i * STEP, GATE_X + (CAUGHT - i) * STEP, 3.2 - i * STEP]);

function waveTexture(kit, A, state) {
  const { P } = kit, RED = kit.css(P.bad), OK = kit.css(A);
  return kit.canvasTex(1200, 340, (g, w, h) => {
    const rows = waveRows(state), X0 = 172, C = 216, XE = 1180, edge = i => X0 + C * (i + 1), Y = { clk: 46, en: 110, ab: 174, acc: 238 }, H = 20;
    const shown = state === 'run' ? CAUGHT : N;   // while it runs, acc is known only up to the beat being checked
    g.fillStyle = P.paper; g.fillRect(0, 0, w, h);
    g.font = '500 34px "IBM Plex Mono", monospace'; g.textBaseline = 'middle'; g.fillStyle = P.ink;
    [['clk', Y.clk], ['en', Y.en], ['a·b', Y.ab], ['acc', Y.acc]].forEach(([s, y]) => g.fillText(s, 28, y + 2));
    g.strokeStyle = P.ink; g.globalAlpha = 0.25; g.lineWidth = 2;
    for (let i = 0; i < N; i++) { g.beginPath(); g.moveTo(edge(i), 16); g.lineTo(edge(i), 266); g.stroke(); }
    g.globalAlpha = 1; g.lineWidth = 4; g.lineJoin = 'miter';
    const line = pts => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    const clk = [];
    for (let x = X0; x < XE; x += C) clk.push([x, Y.clk + H], [x, Y.clk - H], [Math.min(x + C / 2, XE), Y.clk - H], ...(x + C / 2 < XE ? [[x + C / 2, Y.clk + H], [Math.min(x + C, XE), Y.clk + H]] : []));
    line(clk);
    const level = v => Y.en + (v ? -H : H), en = [];
    rows.en.forEach((v, i) => en.push([X0 + C * i, level(v)], [edge(i), level(v)]));
    line([...en, [edge(N - 1), level(0)], [XE, level(0)]]);
    const bus = (y, x0, x1, s, color, alpha = 1, fill = false) => {
      g.strokeStyle = color; g.globalAlpha = alpha;
      g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + 10, y - H); g.lineTo(x1 - 10, y - H); g.lineTo(x1, y); g.lineTo(x1 - 10, y + H); g.lineTo(x0 + 10, y + H); g.closePath(); g.stroke();
      if (fill) { g.globalAlpha = 0.16; g.fillStyle = color; g.fill(); g.globalAlpha = alpha; }
      g.fillStyle = color; g.textAlign = 'center'; g.fillText(s, (x0 + x1) / 2, y + 2); g.textAlign = 'left'; g.globalAlpha = 1;
    };
    rows.ab.forEach((s, i) => bus(Y.ab, X0 + C * i, edge(i), s, P.ink, rows.en[i] ? 1 : 0.4));   // a product that is not taken is faint
    g.strokeStyle = P.ink; line([[edge(N - 1), Y.ab], [XE, Y.ab]]);
    // acc: one span for as long as it holds a value; the beat that was wrong is marked
    const held = [{ x0: X0, x1: edge(0), v: 0, mark: false }];
    rows.acc.slice(0, shown).forEach((v, i) => {
      const x1 = i + 1 < N ? edge(i + 1) : XE, last = held.at(-1), mark = state !== 'run' && i === CAUGHT;
      if (last.v === v && !mark && !last.mark) last.x1 = x1; else held.push({ x0: edge(i), x1, v, mark });
    });
    for (const s of held) bus(Y.acc, s.x0, s.x1, String(s.v), s.mark ? (state === 'bad' ? RED : OK) : P.ink, 1, s.mark);
    g.font = '600 28px "IBM Plex Mono", monospace';
    if (state === 'bad') { g.fillStyle = RED; g.fillText(`✕ acc = ${rows.acc[CAUGHT]}, expected ${wave()[CAUGHT].acc}`, X0, 308); }
    if (state === 'fixed') { g.fillStyle = OK; g.fillText(`✓ fixed · ${N} / ${N} vectors pass`, X0, 308); }
    if (state === 'run') { g.fillStyle = P.ink; g.globalAlpha = 0.55; g.fillText('running…', X0, 308); g.globalAlpha = 1; }
  });
}

export function build(kit) {
  const { THREE, P, box, at } = kit;
  const A = kit.hex(stageById('verif').color);
  const g = new THREE.Group(), y0 = PLOT_Y, still = [plot(kit, W, D)];
  const band = (w, d, y, x, z) => { const t = trim(kit, w, d, y); t.position.x = x; t.position.z = z; return t; };

  // the lab: a flat-roofed block, the waveform wall high on its face and its name over the wall
  const lw = 7.4, lh = 4.6, ld = 2.3, lz = -4.65, front = lz + ld / 2, roofY = y0 + lh;
  still.push(at(box(lw, lh, ld, P.bld), 0, y0 + lh / 2, lz), band(lw, ld, y0 + 0.1, 0, lz), band(lw, ld, roofY - 0.1, 0, lz));
  still.push(at(box(lw + 0.34, 0.22, ld + 0.34, P.roof, 0.05), 0, roofY + 0.11, lz));
  still.push(...put(fins(kit, 2.4, 1.3, 0.26, 12), -2.1, roofY + 0.22, lz), ...put(fins(kit, 2.4, 1.3, 0.26, 12), 2.1, roofY + 0.22, lz));
  const wy = y0 + 2.72;
  still.push(at(box(7.1, 2.16, 0.08, P.bld2, 0.04), 0, wy, front + 0.02));
  // under the wall: one long window, a door, and a step along the front
  still.push(at(box(4.5, 0.8, 0.06, P.bld2, 0.03), -1.1, y0 + 1.0, front + 0.02), at(box(4.3, 0.6, 0.04, 0x86a8c9, 0.02), -1.1, y0 + 1.0, front + 0.05));
  for (const x of [-2.55, -1.1, 0.35]) still.push(at(box(0.07, 0.6, 0.05, P.bld2, 0), x, y0 + 1.0, front + 0.06));
  still.push(at(box(0.95, 1.45, 0.06, P.roof, 0.03), 2.6, y0 + 0.3 + 0.72, front + 0.03), at(box(0.08, 0.2, 0.05, P.pad, 0.02), 2.3, y0 + 1.0, front + 0.07));
  still.push(at(box(7.0, 0.3, 0.5, P.bld2, 0.04), 0, y0 + 0.15, front + 0.25));
  g.add(at(signPlate(kit, 'VERIF', A), 0, roofY - 0.42, front + 0.07));
  const tex = { run: waveTexture(kit, A, 'run'), bad: waveTexture(kit, A, 'bad'), fixed: waveTexture(kit, A, 'fixed') };
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 1.96), new THREE.MeshBasicMaterial({ map: tex.fixed, toneMapped: false }));
  g.add(at(wall, 0, wy, front + 0.065));

  // the belt across the lot, and the scanner gate over it
  const bz = -1.45, bl = 7.3, top = y0 + 0.44, gh = 1.75, gd = 0.9, gw = 1.25;
  still.push(at(box(bl, 0.3, 0.9, P.metal, 0.05), 0, top - 0.15, bz), at(box(bl - 0.2, 0.03, 0.66, P.dark, 0), 0, top + 0.012, bz));
  for (const x of [-3.2, -1.1, 1.1, 3.2]) still.push(at(box(0.16, top - 0.3 - y0, 0.7, P.bld2, 0.02), x, y0 + (top - 0.3 - y0) / 2, bz));
  for (const s of [-1, 1]) still.push(at(box(bl, 0.07, 0.05, P.bld2, 0), 0, top + 0.06, bz + s * 0.42));
  for (const dz of [-1, 1]) for (const dx of [-1, 1]) still.push(at(box(0.14, gh, 0.14, P.bld2, 0.03), GATE_X + dx * (gd / 2 - 0.07), y0 + gh / 2, bz + dz * gw / 2));
  for (const dx of [-1, 1]) still.push(at(box(0.18, 0.2, gw + 0.18, P.bld2, 0.03), GATE_X + dx * (gd / 2 - 0.07), y0 + gh, bz));
  for (const dz of [-1, 1]) still.push(at(box(gd, 0.2, 0.18, P.bld2, 0.03), GATE_X, y0 + gh, bz + dz * gw / 2));
  still.push(at(box(0.5, 0.22, 0.7, P.dark, 0.04), GATE_X, y0 + gh - 0.02, bz), at(box(0.3, 0.1, 0.3, P.roof, 0.03), GATE_X, y0 + gh + 0.14, bz));   // the scanner's head
  g.add(fuse(kit, still));
  const laserMat = new THREE.MeshBasicMaterial({ color: A, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false });
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(gd - 0.3, gh - top - 0.1 + y0, gw - 0.2), laserMat), GATE_X, (top + y0 + gh - 0.1) / 2, bz));
  const scanMat = new THREE.MeshBasicMaterial({ color: A, transparent: true, opacity: 0.85, toneMapped: false });
  const scan = at(new THREE.Mesh(new THREE.BoxGeometry(gd - 0.3, 0.05, gw - 0.2), scanMat), GATE_X, top + 0.6, bz);
  g.add(scan);
  // what ties it into the die: leads at the lab's foot, and buses of traces from the lab down to the belt's legs
  const bus = (i, x) => [[x + i * 0.16, front + 0.62], [x + i * 0.16, bz - 0.6]];
  g.add(gold(kit, [
    ...put(leads(kit, 2.6, 9), -2.1, y0, front + 0.5), ...put(leads(kit, 1.6, 5), 0.9, y0, front + 0.5),
    ...traces(kit, [0, 1, 2].flatMap(i => [bus(i, -3.2), bus(i, 1.0)])),
  ]));

  // the test vectors: one block to each row of the stimulus
  const vs = 0.46;
  const vecs = VEC.map(() => { const m = ownMat(kit, P.neutral); const v = box(vs, vs, vs, m, 0.06); g.add(at(v, 0, top + vs / 2 + 0.03, bz)); return { v, m }; });
  const red = new THREE.Color(P.bad), green = new THREE.Color(A), pale = new THREE.Color(P.neutral);
  let shows = 'fixed', passed = N;

  const pose = u => {
    const a = ease(seg(u, 0, 0.38)), c = ease(seg(u, 0.62, 1));
    const caught = u > 0.38 && u < 0.62;
    passed = 0;
    vecs.forEach(({ v, m }, i) => {
      const [x0, xs, x1] = VEC[i];
      v.position.x = x0 + (xs - x0) * a + (x1 - xs) * c;
      const through = v.position.x > GATE_X + 0.05; if (through) passed++;
      m.color.copy(i === CAUGHT && caught ? red : through ? green : pale);
    });
    shows = u < 0.38 ? 'run' : caught ? 'bad' : 'fixed';
    wall.material.map = tex[shows];
    laserMat.color.copy(caught ? red : green); scanMat.color.copy(caught ? red : green);
    scan.position.y = u >= 1 ? top + 0.7 : top + 0.12 + (y0 + gh - top - 0.4) * (0.5 - 0.5 * Math.cos(u * Math.PI * 6));
  };
  const demo = createDemo(pose);
  const state = () => ({ wall: shows, passed, vectors: N });
  return { group: g, height: roofY + 0.5, playDemo: demo.playDemo, update: demo.update, reset: demo.reset, state };
}

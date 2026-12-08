// ③ Verification: a test lab with a waveform wall, and a scanner gate across the road. Demo: test vectors roll
// through the gate, one is caught (red, the wall marks the mismatch), it is fixed and turns green.
import { stageById } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, ownMat, gable, windows, seg, ease, PLOT_Y } from './parts.js';

const W = 8, D = 6;
const GATE_X = -2.6;
// start x, x where the queue stops (vector 2 at the gate), resting x
const VEC = [[-3.5, -0.4, 4.6], [-4.6, -1.5, 3.5], [-5.7, -2.6, 2.4], [-6.8, -3.7, 1.3], [-7.9, -4.8, -3.6], [-9.0, -5.9, -4.7]];
const CAUGHT = 2;

function waveTexture(kit, A, state) {
  const { P } = kit;
  return kit.canvasTex(1200, 340, (g, w, h) => {
    g.fillStyle = P.paper; g.fillRect(0, 0, w, h);
    g.strokeStyle = P.faint; g.lineWidth = 1;
    for (let x = 160; x < w; x += 42) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x, 292); g.stroke(); }
    g.font = '500 22px "IBM Plex Mono"'; g.fillStyle = P.ink; g.globalAlpha = 0.75;
    ['clk', 'valid', 'dut.data', 'expect'].forEach((s, i) => g.fillText(s, 18, 62 + i * 62));
    g.globalAlpha = 1; g.lineWidth = 3; g.strokeStyle = P.ink;
    const sq = (y, pat) => {
      g.beginPath(); let x = 160; g.moveTo(x, pat[0] ? y - 18 : y + 18);
      pat.forEach(b => { g.lineTo(x, b ? y - 18 : y + 18); x += 42; g.lineTo(x, b ? y - 18 : y + 18); }); g.stroke();
    };
    sq(55, Array.from({ length: 25 }, (_, i) => i % 2));
    sq(117, [0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1]);
    const bus = (y, vals, mark) => {
      let x = 160;
      vals.forEach((v, i) => {
        const bw = 84, col = i === 7 && mark ? mark : P.ink;
        g.strokeStyle = col; g.lineWidth = 3;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y - 18); g.lineTo(x + bw - 8, y - 18); g.lineTo(x + bw, y); g.lineTo(x + bw - 8, y + 18); g.lineTo(x + 8, y + 18); g.closePath(); g.stroke();
        if (i === 7 && mark) { g.globalAlpha = 0.16; g.fillStyle = col; g.fill(); g.globalAlpha = 1; }
        g.fillStyle = col; g.font = '500 18px "IBM Plex Mono"'; g.fillText(v, x + 26, y + 6);
        x += bw;
      });
    };
    const expect = ['3A', '7F', 'C2', '19', '00', 'E4', '5B', 'A1', '6D', '2C', 'F1', '08'];
    const dut = expect.slice(); if (state === 'bad') dut[7] = 'A0';
    const mark = state === 'bad' ? '#c9605c' : state === 'fixed' ? kit.css(A) : null;
    bus(179, dut, mark); bus(241, expect, mark);
    g.font = '600 21px "IBM Plex Mono"';
    if (state === 'bad') { g.fillStyle = '#c9605c'; g.fillText('✕ mismatch @ 1,840 ns', 760, 322); }
    if (state === 'fixed') { g.fillStyle = kit.css(A); g.fillText('✓ fixed · 128 / 128 tests pass', 700, 322); }
    if (state === 'run') { g.fillStyle = P.ink; g.globalAlpha = 0.55; g.fillText('running…', 1040, 322); g.globalAlpha = 1; }
  });
}

export function build(kit, { roadZ }) {
  const { THREE, P, box, at } = kit;
  const A = kit.hex(stageById('verif').color);
  const g = new THREE.Group();
  g.add(plot(kit, W, D));

  // the lab and its waveform wall
  const y0 = PLOT_Y, lz = -3.75, ld = 3.9, lh = 4.0;
  g.add(at(box(7.6, lh, ld, P.bld), 0, y0 + lh / 2, lz));
  g.add(at(box(7.9, 0.3, ld + 0.3, P.bld2), 0, y0 + lh + 0.15, lz));
  g.add(at(gable(kit, 7.9, ld + 0.3, 1.25, P.roof), 0, y0 + lh + 0.3, lz));
  // ground floor under the waveform wall: windows and a door
  g.add(windows(kit, 4, -1.1, y0 + 1.05, lz + ld / 2 + 0.02));
  g.add(at(box(0.85, 1.35, 0.06, P.roof, 0.03), 2.75, y0 + 0.35 + 0.675, lz + ld / 2 + 0.03));
  g.add(at(box(7.0, 0.35, 0.5, P.bld2, 0.04), 0, y0 + 0.175, lz + ld / 2 + 0.25)); // step in front of the wall
  const tex = { run: waveTexture(kit, A, 'run'), bad: waveTexture(kit, A, 'bad'), fixed: waveTexture(kit, A, 'fixed') };
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 1.96), new THREE.MeshBasicMaterial({ map: tex.fixed, toneMapped: false }));
  g.add(at(wall, 0, y0 + 2.8, lz + ld / 2 + 0.01)); // high on the facade, clear of the walker's projection

  // the scanner gate across the road, just before the station point: a short portal with a lit scan volume, deep
  // enough along the road to read as a gate from the camera, which looks along the gate's width. It spans the road
  // only: on the second row the lanes lie between the road and the building, and the posts stand clear of them
  const z0 = roadZ - 1.95, z1 = roadZ + 1.95, mid = (z0 + z1) / 2, gh = 4.4, gd = 1.2, span = z1 - z0 - 0.3;
  for (const z of [z0, z1]) for (const dx of [-1, 1]) g.add(at(box(0.22, gh, 0.22, P.bld2, 0.04), GATE_X + dx * (gd / 2 - 0.11), gh / 2, z));
  for (const dx of [-1, 1]) g.add(at(box(0.26, 0.3, z1 - z0 + 0.26, P.bld2, 0.04), GATE_X + dx * (gd / 2 - 0.11), gh, mid));
  const laserMat = new THREE.MeshBasicMaterial({ color: A, transparent: true, opacity: 0.13, depthWrite: false, toneMapped: false });
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(gd - 0.3, gh - 0.2, span), laserMat), GATE_X, (gh - 0.2) / 2, mid));
  const scanMat = new THREE.MeshBasicMaterial({ color: A, transparent: true, opacity: 0.85, toneMapped: false });
  const scan = at(new THREE.Mesh(new THREE.BoxGeometry(gd - 0.3, 0.06, span), scanMat), GATE_X, 2.4, mid);
  g.add(scan);

  // test vectors on the building side of the road
  const vz = roadZ - 1.25, vs = 0.5;
  const vecs = VEC.map(() => { const m = ownMat(kit, P.neutral); const v = box(vs, vs, vs, m, 0.06); g.add(at(v, 0, vs / 2 + 0.02, vz)); return { v, m }; });
  const red = new THREE.Color(P.bad), green = new THREE.Color(A), pale = new THREE.Color(P.neutral);

  const pose = u => {
    const a = ease(seg(u, 0, 0.38)), c = ease(seg(u, 0.62, 1));
    const caught = u > 0.38 && u < 0.62;
    vecs.forEach(({ v, m }, i) => {
      const [x0, xs, x1] = VEC[i];
      v.position.x = x0 + (xs - x0) * a + (x1 - xs) * c;
      m.color.copy(i === CAUGHT && caught ? red : v.position.x > GATE_X + 0.05 ? green : pale);
    });
    wall.material.map = u < 0.38 ? tex.run : caught ? tex.bad : tex.fixed;
    laserMat.color.copy(caught ? red : green); scanMat.color.copy(caught ? red : green);
    scan.position.y = u >= 1 ? 2.2 : 0.3 + 3.8 * (0.5 - 0.5 * Math.cos(u * Math.PI * 6));
  };
  const demo = createDemo(pose);
  return { group: g, height: lh + 1.75, playDemo: demo.playDemo, update: demo.update, reset: demo.reset };
}

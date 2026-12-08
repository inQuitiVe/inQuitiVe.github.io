// ⑥ Sign-off: a check tower with a timing clock, standing on an IR-drop heat-map floor. Demo: the clock runs,
// the heat map cools from red to green, and a ✓ stamp comes down on it.
import { stageById, toolsAt } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, pedestal, hip, seg, ease, PLOT_Y } from './parts.js';

const W = 7, D = 7;
const COLS = 7, ROWS = 6, TILE = 0.5, PITCH = 0.55;
const RAMP = [[0, 0xced399], [0.45, 0xe7b769], [0.75, 0xdb875c], [1, 0xc35c55]];
const PASS = 0x71a67f;

function heatColor(THREE, h, out) {
  for (let i = 1; i < RAMP.length; i++) if (h <= RAMP[i][0]) {
    const [a, ca] = RAMP[i - 1], [b, cb] = RAMP[i];
    return out.setHex(ca).lerp(new THREE.Color(cb), (h - a) / (b - a));
  }
  return out.setHex(RAMP.at(-1)[1]);
}

export function build(kit) {
  const { THREE, P, box, at, mat } = kit;
  const A = kit.hex(stageById('signoff').color);
  const g = new THREE.Group();
  g.add(plot(kit, W, D));
  const y0 = PLOT_Y;

  // the tower
  const tx = -1.95, tz = -5.0, tw = 2.6, th = 6.2, front = tz + tw / 2;
  g.add(at(box(tw, th, tw, P.bld), tx, y0 + th / 2, tz));
  g.add(at(box(tw + 0.2, 0.5, tw + 0.2, P.bld2, 0.04), tx, y0 + th - 1.0, tz));
  g.add(at(box(tw + 0.4, 0.3, tw + 0.4, P.bld2), tx, y0 + th + 0.15, tz));
  // a clock tower wants a pointed roof
  g.add(at(hip(kit, tw + 0.6, tw + 0.6, 1.8, P.roof), tx, y0 + th + 0.3, tz));
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), mat(P.gold, { roughness: 0.4, metalness: 0.4 })), tx, y0 + th + 2.18, tz));

  // timing clock on the tower's face
  const face = kit.canvasTex(256, 256, (c, w) => {
    c.fillStyle = P.paper; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 2, 0, Math.PI * 2); c.fill();
    c.strokeStyle = P.ink; c.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, r0 = i % 3 ? 100 : 88;
      c.beginPath(); c.moveTo(w / 2 + Math.sin(a) * r0, w / 2 - Math.cos(a) * r0); c.lineTo(w / 2 + Math.sin(a) * 114, w / 2 - Math.cos(a) * 114); c.stroke();
    }
    c.font = '600 20px "IBM Plex Mono"'; c.fillStyle = P.ink; c.textAlign = 'center';
    c.fillText('TIMING', w / 2, 92); c.globalAlpha = 0.6; c.font = '500 17px "IBM Plex Mono"'; c.fillText('slack ≥ 0', w / 2, 182);
  });
  const clockY = y0 + 3.4;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.85, 40), new THREE.MeshBasicMaterial({ map: face, toneMapped: false }));
  g.add(at(disc, tx, clockY, front + 0.02));
  g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.05, 8, 40), mat(P.bld2)), tx, clockY, front + 0.03));
  const hand = new THREE.Group();
  const needle = at(box(0.06, 0.62, 0.03, A, 0), 0, 0.28, 0); hand.add(needle);
  g.add(at(hand, tx, clockY, front + 0.06));

  // IR-drop heat-map floor: hot tiles cool last
  const hx = 1.35, hz = -4.2;
  g.add(at(box(COLS * PITCH + 0.3, 0.12, ROWS * PITCH + 0.3, P.bld2, 0.04), hx, y0 + 0.06, hz));
  const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(TILE, 0.06, TILE), new THREE.MeshStandardMaterial({ roughness: 0.85 }), COLS * ROWS);
  tiles.receiveShadow = true;
  const m4 = new THREE.Matrix4(), heat = [];
  const hot = [[5, 1, 3.0], [1.5, 4, 2.4]];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c;
    m4.makeTranslation(hx + (c - (COLS - 1) / 2) * PITCH, y0 + 0.15, hz + (r - (ROWS - 1) / 2) * PITCH);
    tiles.setMatrixAt(i, m4);
    heat[i] = Math.min(1, Math.max(...hot.map(([x, z, R]) => Math.max(0, 1 - Math.hypot(c - x, r - z) / R))) + 0.08 * ((i * 7) % 3));
  }
  g.add(tiles);
  const col = new THREE.Color(), pass = new THREE.Color(PASS);

  // the ✓ stamp and the mark it leaves
  const floorTop = y0 + 0.18;
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({
    transparent: true, toneMapped: false, depthWrite: false,
    map: kit.canvasTex(256, 256, (c, w) => {
      c.strokeStyle = kit.css(A); c.lineWidth = 14; c.strokeRect(14, 14, w - 28, w - 28);
      c.lineWidth = 26; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(64, 134); c.lineTo(110, 182); c.lineTo(196, 80); c.stroke();
    }),
  }));
  mark.rotation.x = -Math.PI / 2; g.add(at(mark, hx, floorTop + 0.01, hz));
  const stamp = new THREE.Group();
  stamp.add(at(box(1.1, 0.3, 1.1, A, 0.05), 0, 0.15, 0));
  stamp.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 12), mat(P.bld2)), 0, 0.6, 0));
  stamp.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(P.bld2)), 0, 0.98, 0));
  stamp.traverse(m => { if (m.isMesh) m.castShadow = true; });
  g.add(stamp);
  const parkY = floorTop + 2.6;

  g.add(pedestal(kit, A, toolsAt('signoff').length, 2.6, -0.95));

  const pose = u => {
    hand.rotation.z = -u * Math.PI * 4;
    for (let i = 0; i < heat.length; i++) {
      const k = ease(seg(u, 0.08 + 0.42 * heat[i], 0.3 + 0.42 * heat[i]));
      tiles.setColorAt(i, heatColor(THREE, heat[i], col).lerp(pass, k));
    }
    tiles.instanceColor.needsUpdate = true;
    const down = ease(seg(u, 0.78, 0.86)), up = ease(seg(u, 0.9, 1));
    stamp.position.set(hx, parkY + (floorTop - parkY) * down + (parkY - floorTop) * up, hz);
    mark.visible = u >= 0.86;
  };
  const demo = createDemo(pose);
  return { group: g, height: y0 + th + 2.4, playDemo: demo.playDemo, update: demo.update, reset: demo.reset };
}

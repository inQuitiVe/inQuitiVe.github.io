// ⑥ Sign-off: a checking station. The board on its face lists what has to pass before the design may leave
// (lib/thought.js, CHECKS), with a lamp to each; the floor in front is the IR-drop map. No figures: none were computed.
// Demo: the map cools from red to green, the lamps turn green one after another, and the stamp comes down.
import { stageById, toolsAt } from '../../lib/content.js';
import { CHECKS } from '../../lib/thought.js';
import { createDemo } from './demo.js';
import { plot, pedestal, fuse, screen, signPlate, trim, seg, ease, traces, leads, fins, gold, put, PLOT_Y } from './parts.js';

const W = 7, D = 7;
const COLS = 7, ROWS = 6, TILE = 0.5, PITCH = 0.55;
const RAMP = [[0, 0xced399], [0.45, 0xe7b769], [0.75, 0xdb875c], [1, 0xc35c55]];
const PASS = 0x71a67f, LAMP = 0x6fbf86, WAITING = 0xd9d3c7;
const LIT = [0.52, 0.6, 0.68, 0.76];   // when each lamp turns green: the last is IR, after the map has cooled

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
  const g = new THREE.Group(), y0 = PLOT_Y, still = [plot(kit, W, D)];
  const band = (w, d, y, x, z) => { const t = trim(kit, w, d, y); t.position.x = x; t.position.z = z; return t; };

  // the station: a flat-roofed block, the board on its face and its name over the board
  const bx = -2.05, bz = -5.4, bw = 2.7, bh = 4.9, bd = 2.2, front = bz + bd / 2;
  still.push(at(box(bw, bh, bd, P.bld), bx, y0 + bh / 2, bz), band(bw, bd, y0 + 0.1, bx, bz), band(bw, bd, y0 + bh - 0.1, bx, bz));
  still.push(at(box(bw + 0.34, 0.22, bd + 0.34, P.roof, 0.05), bx, y0 + bh + 0.11, bz));
  g.add(at(signPlate(kit, 'SIGN-OFF', A), bx, y0 + bh - 0.52, front + 0.07));

  // the board: a row to each check, its lamp on the left
  const sw = 2.3, sh = 3.3, sy = y0 + 0.55 + sh / 2, PX = 256, rowY = i => sy + sh / 2 - (i + 0.5) * sh / CHECKS.length;
  const lampX = bx - sw / 2 + 78 / PX, dialX = bx - sw / 2 + 506 / PX;
  still.push(at(box(sw + 0.2, sh + 0.2, 0.08, P.bld2, 0.04), bx, sy, front + 0.03));
  g.add(at(screen(kit, sw, sh, (c, w, h) => {
    const row = h / CHECKS.length;
    c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
    c.font = '600 76px "IBM Plex Mono", monospace'; c.textBaseline = 'middle';
    CHECKS.forEach((name, i) => {
      if (i) { c.fillStyle = P.faint; c.fillRect(24, i * row - 2, w - 48, 4); }
      c.fillStyle = P.ink; c.fillText(name, 164, (i + 0.5) * row + 4);
    });
    // TIMING has a small dial; its hand is a part of its own
    const cx = 506, cy = row / 2;
    c.strokeStyle = P.ink; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, 58, 0, Math.PI * 2); c.stroke();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; c.beginPath(); c.moveTo(cx + Math.sin(a) * 44, cy - Math.cos(a) * 44); c.lineTo(cx + Math.sin(a) * 54, cy - Math.cos(a) * 54); c.stroke(); }
  }, PX), bx, sy, front + 0.075));
  const lamps = CHECKS.map((_, i) => {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.05, 28), mat(P.dark)); ring.rotation.x = Math.PI / 2;
    still.push(at(ring, lampX, rowY(i), front + 0.09));
    // a lamp is lit from inside: it keeps its colour whatever the light on the wall
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 28), new THREE.MeshBasicMaterial({ color: WAITING, toneMapped: false })); m.rotation.x = Math.PI / 2;
    g.add(at(m, lampX, rowY(i), front + 0.11)); return { m, on: false };
  });
  const hand = new THREE.Group(); hand.add(at(box(0.04, 0.2, 0.02, A, 0), 0, 0.085, 0));
  g.add(at(hand, dialX, rowY(0), front + 0.1));

  // IR-drop heat-map floor: hot tiles cool last
  const hx = 1.35, hz = -4.2;
  still.push(at(box(COLS * PITCH + 0.3, 0.12, ROWS * PITCH + 0.3, P.bld2, 0.04), hx, y0 + 0.06, hz));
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
  const stamp = fuse(kit, [
    at(box(1.1, 0.3, 1.1, A, 0.05), 0, 0.15, 0),
    at(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 12), mat(P.bld2)), 0, 0.6, 0),
    at(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat(P.bld2)), 0, 0.98, 0),
  ]);
  g.add(stamp);
  const parkY = floorTop + 2.6;

  // what ties it into the die: a heat sink on the roof, leads at the block's foot, and a bus of traces from the
  // block across to the floor the checks are run on
  still.push(...put(fins(kit, 1.9, 1.5, 0.26, 11), bx, y0 + bh + 0.22, bz));
  const bus = (i, pts) => pts.map(([x, z, dx = 0, dz = 0]) => [x + dx * i * 0.16, z + dz * i * 0.16]);
  g.add(gold(kit, [
    ...put(leads(kit, 2.4, 8), bx, y0, front),
    ...traces(kit, [0, 1, 2].flatMap(i => [
      bus(i, [[bx - 0.3, front + 0.3, 1, 0], [bx - 0.3, -2.2, 1, 0]]),
    ])),
  ]));
  g.add(fuse(kit, still));
  g.add(pedestal(kit, A, toolsAt('signoff').length, 2.6, -0.95));

  const pose = u => {
    hand.rotation.z = -u * Math.PI * 4;
    for (let i = 0; i < heat.length; i++) {
      const k = ease(seg(u, 0.08 + 0.42 * heat[i], 0.3 + 0.42 * heat[i]));
      tiles.setColorAt(i, heatColor(THREE, heat[i], col).lerp(pass, k));
    }
    tiles.instanceColor.needsUpdate = true;
    lamps.forEach((l, i) => { l.on = u >= LIT[i]; l.m.material.color.setHex(l.on ? LAMP : WAITING); });
    const down = ease(seg(u, 0.78, 0.86)), up = ease(seg(u, 0.9, 1));
    stamp.position.set(hx, parkY + (floorTop - parkY) * down + (parkY - floorTop) * up, hz);
    mark.visible = u >= 0.86;
  };
  const demo = createDemo(pose);
  // which lamps are green and whether the mark is down: the tests compare it with CHECKS
  const state = () => ({ lamps: lamps.map(l => l.on), stamped: mark.visible });
  return { group: g, height: y0 + bh + 0.4, playDemo: demo.playDemo, update: demo.update, reset: demo.reset, state };
}

// What makes the board a small town: trees on the free ground, lamp posts along the road, and little carts
// carrying wafers up and down it.
import { THREE, P, mat, box, at, canvasTex, rng } from './kit.js';
import { ROAD_HALF, offsetPoint } from '../lib/path.js';
import { footprintRect } from '../lib/layout.js';
import { STATIONS, SPUR } from '../../data.js';

const CROWNS = [0x3e9c6c, 0x55ad6e, 0x2f8f73, 0x6dbb63, 0xf6a5b6];   // greens darker than the board, and one in blossom
const CART_STRIPES = [0x4c7dd9, 0xd98a1c, 0x2f9e6b, 0xd0623a];
const CART_OFF = 1.0, CART_SPEED = 2.4;

export function createProps(road, die, reducedMotion = false) {
  const g = new THREE.Group();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const inst = (geo, material, n) => { const m = new THREE.InstancedMesh(geo, material, n); m.castShadow = m.receiveShadow = true; g.add(m); return m; };

  // ---- trees: in twos and threes wherever the board is free
  const free = die.userData.free, { x0, x1, z0, z1 } = road.bounds, rnd = rng(41), trees = [];
  const fits = (x, z, r) => free(x, z, r) && !trees.some(t => Math.hypot(t.x - x, t.z - z) < t.r + r + 0.25);
  for (let tries = 0; trees.length < 38 && tries < 8000; tries++) {
    let x = x0 + 3 + rnd() * (x1 - x0 - 6), z = z0 + 3 + rnd() * (z1 - z0 - 6), r = 0.55 + rnd() * 0.3;
    if (!fits(x, z, r)) continue;
    const pine = rnd() < 0.3, tone = Math.floor(rnd() * CROWNS.length);
    trees.push({ x, z, r, pine, tone });
    for (let k = 0; k < 2 && rnd() < 0.7; k++) {
      const a = rnd() * Math.PI * 2, r2 = 0.45 + rnd() * 0.3, d = r + r2 + 0.3;
      if (fits(x + Math.cos(a) * d, z + Math.sin(a) * d, r2)) trees.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, r: r2, pine, tone: (tone + k + 1) % CROWNS.length });
    }
  }
  const rounds = trees.filter(t => !t.pine), pines = trees.filter(t => t.pine);
  const trunks = inst(new THREE.CylinderGeometry(0.09, 0.13, 1, 8), mat(0x9b6b4b), trees.length);
  trees.forEach((t, i) => { const h = t.pine ? 0.45 : 0.7 + t.r * 0.4; trunks.setMatrixAt(i, m4.compose(pos.set(t.x, h / 2, t.z), q.identity(), scl.set(1, h, 1))); });
  const crown = inst(new THREE.SphereGeometry(1, 16, 12), mat(0xffffff, { roughness: 0.95 }), rounds.length * 2);
  rounds.forEach((t, i) => {
    const y = 0.7 + t.r * 1.1, c = col.set(CROWNS[t.tone]);
    crown.setMatrixAt(i * 2, m4.compose(pos.set(t.x, y, t.z), q.identity(), scl.set(t.r, t.r * 0.92, t.r))); crown.setColorAt(i * 2, c);
    // a second, smaller ball to one side makes the crown lumpy rather than a lollipop
    const a = (t.x * 7 + t.z * 3) % (Math.PI * 2), k = t.r * 0.62;
    crown.setMatrixAt(i * 2 + 1, m4.compose(pos.set(t.x + Math.cos(a) * t.r * 0.55, y + t.r * 0.45, t.z + Math.sin(a) * t.r * 0.55), q.identity(), scl.set(k, k, k)));
    crown.setColorAt(i * 2 + 1, c.offsetHSL(0, 0, 0.04));
  });
  const cone = inst(new THREE.ConeGeometry(1, 1, 14), mat(0xffffff, { roughness: 0.95 }), pines.length * 2);
  pines.forEach((t, i) => {
    const c = col.set(CROWNS[t.tone % 3]), w = t.r * 0.95;
    cone.setMatrixAt(i * 2, m4.compose(pos.set(t.x, 0.4 + w * 0.9, t.z), q.identity(), scl.set(w, w * 1.8, w))); cone.setColorAt(i * 2, c);
    cone.setMatrixAt(i * 2 + 1, m4.compose(pos.set(t.x, 0.4 + w * 1.9, t.z), q.identity(), scl.set(w * 0.7, w * 1.4, w * 0.7))); cone.setColorAt(i * 2 + 1, c.offsetHSL(0, 0, 0.04));
  });

  // ---- lamp posts: on the left of travel (the side without the pavement), leaning over the road, skipping the stations
  const stops = [...STATIONS, SPUR].map(s => { const a = road.stationAt[s.id]; return road[a.track].pointAt(a.s); });
  const plots = [...STATIONS, SPUR].map(s => footprintRect(road, s.id));
  const lamps = [];
  for (let s = 5; s < road.main.length - 5; s += 8.5) {
    const p = offsetPoint(road.main, s, -(ROAD_HALF + 0.7)), t = road.main.tangentAt(s);
    if (stops.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 5.4)) continue;
    if (plots.some(r => p.x > r.x0 - 0.9 && p.x < r.x1 + 0.9 && p.z > r.z0 - 0.9 && p.z < r.z1 + 0.9)) continue;
    lamps.push({ p, a: Math.atan2(-t.z, t.x) });
  }
  const pole = mat(0x5b6878, { roughness: 0.7 });
  const poles = inst(new THREE.CylinderGeometry(0.055, 0.07, 2.5, 8), pole, lamps.length);
  const feet = inst(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 12), pole, lamps.length);
  const arms = inst(new THREE.BoxGeometry(0.06, 0.06, 0.6), pole, lamps.length);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe9a8, toneMapped: false }), lamps.length);
  g.add(bulbs);
  lamps.forEach(({ p, a }, i) => {
    q.setFromAxisAngle(up, a);
    // local +z points from the pole to the road (the pole stands on the left of travel)
    const over = pos.set(0, 0, 1).applyQuaternion(q).clone();
    poles.setMatrixAt(i, m4.compose(pos.set(p.x, 1.25, p.z), q, scl.set(1, 1, 1)));
    feet.setMatrixAt(i, m4.compose(pos.set(p.x, 0.07, p.z), q, scl.set(1, 1, 1)));
    arms.setMatrixAt(i, m4.compose(pos.set(p.x + over.x * 0.27, 2.47, p.z + over.z * 0.27), q, scl.set(1, 1, 1)));
    bulbs.setMatrixAt(i, m4.compose(pos.set(p.x + over.x * 0.55, 2.32, p.z + over.z * 0.55), q, scl.set(1, 1, 1)));
  });

  // ---- wafer carts: two each way, keeping to the right
  const waferTop = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.35, map: canvasTex(128, 128, (c, w) => {
    c.fillStyle = '#cfd3f2'; c.fillRect(0, 0, w, w);
    c.strokeStyle = 'rgba(90,96,160,0.55)'; c.lineWidth = 2;
    for (let i = 10; i < w; i += 18) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, w); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
  }) });
  const rim = mat(0xb9bde0, { roughness: 0.4, metalness: 0.3 }), wheel = mat(P.dark), shell = mat(0xfdfaf3, { roughness: 0.7 });
  const wheelGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12), waferGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.04, 28);
  const L = road.main.length, S0 = 1, S1 = L - 2.6;
  const carts = CART_STRIPES.map((stripe, i) => {
    const c = new THREE.Group();
    c.add(at(box(0.98, 0.26, 0.62, shell, 0.08), 0, 0.3, 0), at(box(1.0, 0.07, 0.64, stripe, 0.02), 0, 0.26, 0));
    for (const dx of [-0.3, 0.3]) for (const dz of [-0.31, 0.31]) { const w = new THREE.Mesh(wheelGeo, wheel); w.rotation.x = Math.PI / 2; c.add(at(w, dx, 0.1, dz)); }
    const wafer = new THREE.Mesh(waferGeo, [rim, waferTop, rim]); wafer.castShadow = true;
    c.add(at(wafer, -0.05, 0.47, 0), at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: stripe })), 0.42, 0.47, 0));
    g.add(c);
    const dir = i % 2 ? -1 : 1;
    return { group: c, dir, s: S0 + (S1 - S0) * ((i >> 1) * 0.5 + (dir > 0 ? 0.18 : 0.43)) };
  });
  const placeCarts = () => {
    for (const c of carts) {
      const p = offsetPoint(road.main, c.s, CART_OFF * c.dir), t = road.main.tangentAt(c.s);
      c.group.position.set(p.x, 0.02, p.z);
      c.group.rotation.y = Math.atan2(-t.z * c.dir, t.x * c.dir);
      // a cart grows out of the road at one end and sinks back at the other
      c.group.scale.setScalar(Math.max(0.001, Math.min(1, (c.s - S0) / 1.2, (S1 - c.s) / 1.2)));
    }
  };
  placeCarts();

  return {
    group: g,
    update(dt) {
      if (reducedMotion) return;
      for (const c of carts) { c.s += c.dir * CART_SPEED * dt; if (c.s > S1) c.s = S0; else if (c.s < S0) c.s = S1; }
      placeCarts();
    },
  };
}

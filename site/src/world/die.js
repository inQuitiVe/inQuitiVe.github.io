// The die as an architectural model: a slab on a base, cell rows, a pad ring and low macro plates.
import { THREE, P, mat, box, at, rng } from './kit.js';
import { footprintRect } from '../lib/layout.js';
import { STATIONS, SPUR } from '../../data.js';

export function createDie(road) {
  const g = new THREE.Group();
  const { x0, x1, z0, z1 } = road.bounds;
  const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat(P.ground));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -1.3; ground.receiveShadow = true; ground.name = 'ground';
  g.add(ground);
  g.add(at(box(W + 7, 0.9, D + 7, P.bld2, 0.4), cx, -0.85, cz));
  const slab = at(box(W, 0.6, D, P.floor, 0.12), cx, -0.3, cz);
  g.add(slab);

  // seal ring
  for (const [w, d, x, z] of [[W - 1, 0.25, cx, z0 + 0.5], [W - 1, 0.25, cx, z1 - 0.5], [0.25, D - 1, x0 + 0.5, cz], [0.25, D - 1, x1 - 0.5, cz]]) {
    const s = at(box(w, 0.08, d, P.metal, 0), x, 0.04, z); s.castShadow = false; g.add(s);
  }

  // standard-cell rows
  const rows = [];
  for (let z = z0 + 2.4; z < z1 - 2; z += 1.2) rows.push(x0 + 2.4, 0.004, z, x1 - 2.4, 0.004, z);
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(rows, 3)),
    new THREE.LineBasicMaterial({ color: P.floorLine, transparent: true, opacity: 0.45 })));

  const clear = (x, z, margin) => ['main', 'spur'].every(t => road[t].nearest(x, z).d > margin);
  const m4 = new THREE.Matrix4();

  // pad ring
  const pads = [];
  for (let x = x0 + 3; x <= x1 - 3; x += 3) pads.push([x, z0 + 1.6], [x, z1 - 1.6]);
  for (let z = z0 + 4.6; z <= z1 - 4.6; z += 3) pads.push([x0 + 1.6, z], [x1 - 1.6, z]);
  const kept = pads.filter(([x, z]) => clear(x, z, 6.2));
  const padMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.16, 1.2), mat(P.pad, { roughness: 0.6, metalness: 0.2 }), kept.length);
  kept.forEach(([x, z], i) => padMesh.setMatrixAt(i, m4.makeTranslation(x, 0.08, z)));
  padMesh.receiveShadow = true;
  g.add(padMesh);

  // macro plates: behind and to the sides only, never in the foreground or on a building plot
  const plots = [...STATIONS, SPUR].map(s => footprintRect(road, s.id));
  const onPlot = (x, z, w, d) => plots.some(r => x + w / 2 > r.x0 - 1.5 && x - w / 2 < r.x1 + 1.5 && z + d / 2 > r.z0 - 1.5 && z - d / 2 < r.z1 + 1.5);
  const rnd = rng(11), plates = [];
  for (let tries = 0; plates.length < 46 && tries < 4000; tries++) {
    const w = 1.6 + rnd() * 3.4, d = 1.3 + rnd() * 2.8, h = 0.1 + rnd() * rnd() * 0.5;
    const x = x0 + 4 + rnd() * (W - 8), z = z0 + 4 + rnd() * (D - 8);
    if (z > 27 || !clear(x, z, 6.6 + Math.max(w, d) / 2) || onPlot(x, z, w, d)) continue;
    if (plates.some(p => Math.abs(p.x - x) < (p.w + w) / 2 + 0.6 && Math.abs(p.z - z) < (p.d + d) / 2 + 0.6)) continue;
    plates.push({ x, z, w, d, h, tone: rnd() < 0.5 });
  }
  const plateMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(0xffffff), plates.length);
  const col = new THREE.Color();
  plates.forEach((p, i) => {
    plateMesh.setMatrixAt(i, m4.compose(new THREE.Vector3(p.x, p.h / 2, p.z), new THREE.Quaternion(), new THREE.Vector3(p.w, p.h, p.d)));
    plateMesh.setColorAt(i, col.set(p.tone ? P.bld2 : P.bld));
  });
  plateMesh.castShadow = plateMesh.receiveShadow = true;
  g.add(plateMesh);
  return g;
}

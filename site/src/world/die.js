// The die: a slab of silicon in its package, built up like a small city. Blocks of standard cells are its
// low-rise streets, memory macros its flat-roofed halls and a few IP cores its towers; the power grid is drawn on
// the silicon between them. A gold pad ring runs round the edge, and from each pad a bond wire arches out to a
// finger on the package.
import { THREE, P, mat, box, at, fuse, canvasTex, rng } from './kit.js';
import { footprintRect } from '../lib/layout.js';
import { cityBlocks, blockCells, bondWires, PACKAGE } from '../lib/city.js';
import { STOPS } from '../../data.js';

// what the city is built of: five greyed hues for the blocks, the lot a block stands on, a macro's walls
const CITY = [0x8ea3cc, 0xa998c0, 0x86b0b8, 0xd0bfa6, 0xc3a4ad], LOT = 0xb9c6e2, WALL = 0x8793b3;

export function createDie(road) {
  const g = new THREE.Group();
  const { x0, x1, z0, z1 } = road.bounds;
  const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat(P.ground));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -1.3; ground.receiveShadow = true; ground.name = 'ground';
  g.add(ground);
  // the package the die is bonded into, and the die itself
  g.add(at(box(W + 2 * PACKAGE, 0.9, D + 2 * PACKAGE, P.board, 0.4), cx, -0.85, cz));
  // the silicon's top face shows what is routed on it: cell rows with a rail along each edge, wider straps across
  // them with a via at every crossing, and the stubs of filler cells in between
  const TILE = 4.8, silicon = canvasTex(512, 512, (c, w) => {
    const u = w / TILE, rnd = rng(3), line = 'rgba(92,110,162,', css = n => `#${n.toString(16).padStart(6, '0')}`;
    c.fillStyle = css(P.floor); c.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) {                                    // metal fill: small pale tiles
      c.fillStyle = `rgba(255,255,255,${0.04 + rnd() * 0.06})`;
      c.fillRect(Math.floor(rnd() * 64) * 8 + 1, Math.floor(rnd() * 64) * 8 + 1, 6, 6);
    }
    for (let r = 0; r < 4; r++) {
      const y = (r + 0.5) * 1.2 * u;
      c.fillStyle = line + '0.5)'; c.fillRect(0, y - 4, w, 3); c.fillRect(0, y + 1, w, 3);   // the two rails of a row
      c.fillStyle = line + '0.22)';
      for (let x = 6 + rnd() * 10; x < w - 8; x += 9 + rnd() * 16) c.fillRect(x, y + 12, 2, 1.2 * u - 24);   // filler cells
    }
    for (const [x, half] of [[0.25 * w, 7], [0.75 * w, 4]]) {          // straps, and their vias down to the rails
      c.fillStyle = line + '0.42)'; c.fillRect(x - half, 0, 2 * half, w);
      c.fillStyle = 'rgba(245,246,250,0.75)';
      for (let r = 0; r < 4; r++) c.fillRect(x - 3, (r + 0.5) * 1.2 * u - 3, 6, 6);
    }
  });
  silicon.wrapS = silicon.wrapT = THREE.RepeatWrapping; silicon.repeat.set(W / TILE, D / TILE);
  const side = mat(P.floor), slab = new THREE.Mesh(new THREE.BoxGeometry(W, 0.6, D), [side, side, new THREE.MeshStandardMaterial({ map: silicon, roughness: 0.9 }), side, side, side]);
  slab.castShadow = slab.receiveShadow = true;
  g.add(at(slab, cx, -0.3, cz));

  // seal ring
  for (const [w, d, x, z] of [[W - 1, 0.25, cx, z0 + 0.5], [W - 1, 0.25, cx, z1 - 0.5], [0.25, D - 1, x0 + 0.5, cz], [0.25, D - 1, x1 - 0.5, cz]]) {
    const s = at(box(w, 0.08, d, P.gold, 0), x, 0.04, z); s.castShadow = false; g.add(s);
  }

  const clear = (x, z, margin) => road.tracks.every(t => road[t].nearest(x, z).d > margin);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const v3 = new THREE.Vector3(), s3 = new THREE.Vector3();

  // pad ring
  const pads = [];
  for (let x = x0 + 3; x <= x1 - 3; x += 3) pads.push([x, z0 + 1.6], [x, z1 - 1.6]);
  for (let z = z0 + 4.6; z <= z1 - 4.6; z += 3) pads.push([x0 + 1.6, z], [x1 - 1.6, z]);
  const kept = pads.filter(([x, z]) => clear(x, z, 6.2));
  const padMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.16, 1.2), mat(P.pad, { roughness: 0.5, metalness: 0.3 }), kept.length);
  kept.forEach(([x, z], i) => padMesh.setMatrixAt(i, m4.makeTranslation(x, 0.08, z)));
  padMesh.receiveShadow = true;
  g.add(padMesh);

  // bond wires: one from every pad, over the die's edge and down to a gold finger on the package
  const gold = mat(P.gold, { roughness: 0.55, metalness: 0.25 });
  const wires = bondWires(road.bounds, kept), top = -0.4;   // the package's top face
  const fingers = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.07, 0.8), gold, wires.length);
  g.add(fuse(wires.map(({ from, to, peak }) => {
    const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(from.x, 0.16, from.z), new THREE.Vector3(from.x, 0.16 + peak * 1.9, from.z),
      new THREE.Vector3(to.x, top + peak * 1.5, to.z), new THREE.Vector3(to.x, top + 0.07, to.z));
    return new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.045, 5), gold);
  }), gold));
  wires.forEach(({ from, to }, i) => {
    const dx = Math.sign(to.x - from.x), dz = Math.sign(to.z - from.z);   // the finger lies along the wire, its inner end under it
    fingers.setMatrixAt(i, m4.compose(v3.set(to.x + dx * 0.75, top + 0.035, to.z + dz * 0.75), q.setFromAxisAngle(up, dz ? Math.PI / 2 : 0), s3.set(1, 1, 1)));
  });
  fingers.receiveShadow = true;
  g.add(fingers);

  // the city: every block stands on a lot; a cell block is rows of small boxes, a tower a podium and a shaft with
  // a gold cap, a macro one slab whose roof shows its memory array
  const plots = STOPS.map(s => footprintRect(road, s.id));
  const onPlot = (x, z, w, d) => plots.some(r => x + w / 2 > r.x0 - 1.5 && x - w / 2 < r.x1 + 1.5 && z + d / 2 > r.z0 - 1.5 && z - d / 2 < r.z1 + 1.5);
  const blocks = cityBlocks(road, plots), boxes = [], tone = rng(5);
  for (const b of blocks) {
    boxes.push({ x: b.x, y: 0.025, z: b.z, w: b.w + 0.3, h: 0.05, d: b.d + 0.3, c: LOT });
    if (b.kind === 'cells') {
      const cells = blockCells(b), rows = [...new Set(cells.map(c => c.z))];
      for (const c of cells) boxes.push({ x: c.x, y: 0.05 + c.h / 2, z: c.z, w: c.w, h: c.h, d: c.d, c: CITY[b.tone], l: (tone() - 0.5) * 0.07 });
      // a power rail along both edges of every row, and straps over the cells that tie the rails together
      for (const z of [...rows.map(r => r - 0.41), rows.at(-1) + 0.41]) boxes.push({ x: b.x, y: 0.05 + 0.03, z, w: b.w, h: 0.06, d: 0.1, c: CITY[b.tone], l: -0.2 });
      for (let n = Math.max(1, Math.round(b.w / 1.7)), i = 0; i < n; i++) {
        const x = b.x - b.w / 2 + b.w * (i + 0.5) / n;
        boxes.push({ x, y: 0.05 + b.h + 0.015, z: b.z, w: 0.12, h: 0.03, d: b.d - 0.2, c: CITY[b.tone], l: 0.13 });
      }
    }
    if (b.kind === 'tower') {
      const ph = b.h * 0.3, sw = b.w * 0.62, sd = b.d * 0.62, pw = b.w - 0.3, pd = b.d - 0.3;
      boxes.push({ x: b.x, y: 0.05 + ph / 2, z: b.z, w: pw, h: ph, d: pd, c: CITY[b.tone], l: -0.03 });
      boxes.push({ x: b.x, y: 0.05 + b.h / 2, z: b.z, w: sw, h: b.h, d: sd, c: CITY[b.tone], l: 0.04 });
      // an IP core: leads all round its podium, seams round its shaft, a lid with a gold land on top
      for (let n = Math.floor(pw / 0.34), i = 0; i < n; i++) for (const s of [-1, 1]) boxes.push({ x: b.x - pw / 2 + pw * (i + 0.5) / n, y: 0.05 + 0.04, z: b.z + s * (pd / 2 + 0.07), w: 0.14, h: 0.08, d: 0.2, c: P.gold });
      for (let n = Math.floor(pd / 0.34), i = 0; i < n; i++) for (const s of [-1, 1]) boxes.push({ x: b.x + s * (pw / 2 + 0.07), y: 0.05 + 0.04, z: b.z - pd / 2 + pd * (i + 0.5) / n, w: 0.2, h: 0.08, d: 0.14, c: P.gold });
      boxes.push({ x: b.x, y: 0.05 + ph + 0.02, z: b.z, w: pw - 0.16, h: 0.04, d: pd - 0.16, c: CITY[b.tone], l: -0.12 });
      for (let y = ph + 0.3; y < b.h - 0.15; y += 0.42) boxes.push({ x: b.x, y: 0.05 + y, z: b.z, w: sw + 0.03, h: 0.045, d: sd + 0.03, c: CITY[b.tone], l: -0.1 });
      boxes.push({ x: b.x, y: 0.05 + b.h + 0.02, z: b.z, w: sw + 0.08, h: 0.06, d: sd + 0.08, c: CITY[b.tone], l: 0.1 });
      boxes.push({ x: b.x, y: 0.05 + b.h + 0.08, z: b.z, w: sw * 0.5, h: 0.08, d: sd * 0.5, c: P.gold });
    }
    if (b.kind === 'macro') {
      // a guard ring round the memory, and its pins along the south edge
      const w = b.w - 0.3, d = b.d - 0.3;
      for (const s of [-1, 1]) {
        boxes.push({ x: b.x, y: 0.05 + 0.05, z: b.z + s * (d / 2 + 0.07), w: w + 0.24, h: 0.1, d: 0.07, c: WALL, l: -0.08 });
        boxes.push({ x: b.x + s * (w / 2 + 0.07), y: 0.05 + 0.05, z: b.z, w: 0.07, h: 0.1, d: d + 0.24, c: WALL, l: -0.08 });
      }
      for (let n = Math.floor(w / 0.3), i = 0; i < n; i++) boxes.push({ x: b.x - w / 2 + w * (i + 0.5) / n, y: 0.05 + b.h * 0.5, z: b.z + d / 2 + 0.02, w: 0.1, h: 0.1, d: 0.05, c: P.gold });
    }
  }
  const cityMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(0xffffff), boxes.length);
  boxes.forEach((b, i) => {
    cityMesh.setMatrixAt(i, m4.compose(v3.set(b.x, b.y, b.z), q.identity(), s3.set(b.w, b.h, b.d)));
    cityMesh.setColorAt(i, col.set(b.c).offsetHSL(0, 0, b.l ?? 0));
  });
  cityMesh.castShadow = cityMesh.receiveShadow = true;
  g.add(cityMesh);
  const macros = blocks.filter(b => b.kind === 'macro');
  const array = new THREE.MeshStandardMaterial({ roughness: 0.85, map: canvasTex(256, 256, (c, w) => {
    const ink = 'rgba(70,80,120,';
    c.fillStyle = '#f1f1f6'; c.fillRect(0, 0, w, w);
    c.fillStyle = ink + '0.2)'; c.fillRect(0, 0, w, 30); c.fillRect(0, 0, 30, w);                     // the decoders along two sides
    c.fillStyle = ink + '0.12)'; c.fillRect(30, w - 34, w - 30, 34);                                   // the sense amplifiers
    c.fillStyle = ink + '0.5)';
    for (let i = 38; i < w - 8; i += 10) { c.fillRect(i, 8, 5, 14); c.fillRect(8, i, 14, 5); c.fillRect(i, w - 24, 5, 12); }   // drivers, one per line
    c.strokeStyle = ink + '0.3)'; c.lineWidth = 1.5;
    for (let i = 40.5; i < w - 6; i += 10) { c.beginPath(); c.moveTo(i, 36); c.lineTo(i, w - 38); c.stroke(); }                // bit lines
    for (let i = 40.5; i < w - 38; i += 10) { c.beginPath(); c.moveTo(36, i); c.lineTo(w - 6, i); c.stroke(); }                // word lines
    c.strokeStyle = ink + '0.55)'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, w - 4);
  }) });
  const wall = mat(0xffffff), macroMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), [wall, wall, array, wall, wall, wall], macros.length);
  macros.forEach((b, i) => {
    macroMesh.setMatrixAt(i, m4.compose(v3.set(b.x, 0.05 + b.h / 2, b.z), q.identity(), s3.set(b.w - 0.3, b.h, b.d - 0.3)));
    macroMesh.setColorAt(i, col.set(CITY[b.tone]).lerp(new THREE.Color(WALL), 0.35));
  });
  macroMesh.castShadow = macroMesh.receiveShadow = true;
  g.add(macroMesh);

  // gold traces: from every other pad straight in, a 45-degree jog, straight on, ending in a via; a trace stops
  // short of the road, the lanes, the plots and the blocks
  const blocked = (x, z) => !clear(x, z, 6.4) || onPlot(x, z, 0.4, 0.4) || x < x0 + 2.4 || x > x1 - 2.4 || z < z0 + 2.4 || z > z1 - 2.4
    || blocks.some(p => Math.abs(p.x - x) < p.w / 2 + 0.5 && Math.abs(p.z - z) < p.d / 2 + 0.5);
  const segs = [], vias = [], tr = rng(23);
  kept.forEach(([px, pz], i) => {
    if (i % 2) return;
    // inward direction from the pad's edge of the board
    const dir = Math.abs(pz - (z0 + 1.6)) < 0.01 ? [0, 1] : Math.abs(pz - (z1 - 1.6)) < 0.01 ? [0, -1] : px < cx ? [1, 0] : [-1, 0];
    const side = tr() < 0.5 ? 1 : -1, jog = [dir[0] + side * dir[1], dir[1] + side * dir[0]].map(v => v * Math.SQRT1_2);
    let x = px + dir[0] * 0.6, z = pz + dir[1] * 0.6, drawn = 0;
    for (const [d, len] of [[dir, 2 + tr() * 5], [jog, 1 + tr() * 2.5], [dir, 1 + tr() * 4]]) {
      let l = 0;
      while (l < len && !blocked(x + d[0] * (l + 0.5), z + d[1] * (l + 0.5))) l += 0.5;
      if (l < 0.5) break;
      segs.push({ x: x + d[0] * l / 2, z: z + d[1] * l / 2, l, a: Math.atan2(-d[1], d[0]) });
      x += d[0] * l; z += d[1] * l; drawn += l;
      if (l < len) break;
    }
    if (drawn >= 1.5) vias.push([x, z]);
  });
  const traceMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.03, 0.14), gold, segs.length);
  segs.forEach((s, i) => traceMesh.setMatrixAt(i, m4.compose(new THREE.Vector3(s.x, 0.015, s.z), q.setFromAxisAngle(up, s.a), new THREE.Vector3(s.l + 0.14, 1, 1))));
  const viaMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 20), gold, vias.length);
  const holeMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12), mat(P.board), vias.length);
  vias.forEach(([x, z], i) => { viaMesh.setMatrixAt(i, m4.makeTranslation(x, 0.025, z)); holeMesh.setMatrixAt(i, m4.makeTranslation(x, 0.03, z)); });
  traceMesh.receiveShadow = viaMesh.receiveShadow = true;
  g.add(traceMesh, viaMesh, holeMesh);

  // for the props: is a spot of this radius free of the road, the lanes, the plots, the blocks and the traces?
  g.userData.free = (x, z, r) => x > x0 + 3 && x < x1 - 3 && z > z0 + 3 && z < z1 - 3 && clear(x, z, 6.3 + r) && !onPlot(x, z, 2 * r, 2 * r)
    && !blocks.some(p => Math.abs(p.x - x) < p.w / 2 + r + 0.45 && Math.abs(p.z - z) < p.d / 2 + r + 0.45)
    && !segs.some(s => Math.hypot(s.x - x, s.z - z) < s.l / 2 + r + 0.2) && !vias.some(v => Math.hypot(v[0] - x, v[1] - z) < r + 0.5);
  return g;
}

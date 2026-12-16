// The die: a slab of silicon in its package, soldered to a board. Its floorplan is drawn low on the silicon: blocks
// of standard cells as rows between the power rails, and memory macros as flat-roofed slabs. A gold pad ring runs
// round the edge; from each pad a bond wire arches out to a finger on the package, and the package's leads go down
// to lands on the board, whose traces fan out from them.
import { THREE, P, mat, box, at, fuse, canvasTex, rng } from './kit.js';
import { footprintRect } from '../lib/layout.js';
import { cityBlocks, bondWires, PACKAGE, PITCH_X, PITCH_Z, INSET_X, INSET_Z } from '../lib/city.js';
import { STOPS } from '../../data.js';

// what the floorplan is built of, all close to the ground's own green so that only the stations carry colour:
// a block's cells, the lot it lies on, a macro's walls
const BLOCK = 0x628f74, LOT = 0x86ae93, WALL = 0x557d66;
// the board the package is soldered to: its solder mask, its traces, its silkscreen, and the tin of the leads
const BOARD = 0x6f8c85, TRACE = 0x93b0a3, SILK = 0xe9efe7, TIN = 0xd3d6d8;
const REACH = 9.5;   // how far the traces fan out past the package
const BOARD_REACH = 200;   // how far the board reaches: past every edge of a tall phone's screen, so no table shows round it

const MARK_Z = -7;   // where along the east ledge the marking is

export function createDie(road) {
  const g = new THREE.Group();
  const { x0, x1, z0, z1 } = road.bounds;
  const W = x1 - x0, D = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;

  // what the package stands on: the table, and on it the board. The finale lifts the die off both (it hides 'ground').
  const table = new THREE.Group(); table.name = 'ground';
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat(P.ground));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -1.3; ground.receiveShadow = true;
  table.add(ground); g.add(table);
  // the package the die is bonded into, and the die itself
  g.add(at(box(W + 2 * PACKAGE, 0.9, D + 2 * PACKAGE, P.board, 0.4), cx, -0.85, cz));
  // the silicon's top face shows what is routed on it: cell rows with a rail along each edge, wider straps across
  // them with a via at every crossing, and the stubs of filler cells in between
  const TILE = 2 * PITCH_X, silicon = canvasTex(512, 512, (c, w) => {
    const u = w / TILE, rnd = rng(3), line = 'rgba(196,228,204,',   // paler than the ground, as traces under a board's green mask are
       css = n => `#${n.toString(16).padStart(6, '0')}`;
    c.fillStyle = css(P.floor); c.fillRect(0, 0, w, w);
    for (let i = 0; i < 260; i++) {                                    // metal fill: small pale tiles
      c.fillStyle = `rgba(255,255,255,${0.04 + rnd() * 0.06})`;
      c.fillRect(Math.floor(rnd() * 64) * 8 + 1, Math.floor(rnd() * 64) * 8 + 1, 6, 6);
    }
    for (let r = 0; r < 4; r++) {
      const y = (r + 0.5) * PITCH_Z * u;
      c.fillStyle = line + '0.5)'; c.fillRect(0, y - 4, w, 3); c.fillRect(0, y + 1, w, 3);   // the two rails of a row
      c.fillStyle = line + '0.22)';
      for (let x = 6 + rnd() * 10; x < w - 8; x += 9 + rnd() * 16) c.fillRect(x, y + 12, 2, PITCH_Z * u - 24);   // filler cells
    }
    for (const [x, half] of [[0.25 * w, 7], [0.75 * w, 4]]) {          // straps, and their vias down to the rails
      c.fillStyle = line + '0.42)'; c.fillRect(x - half, 0, 2 * half, w);
      c.fillStyle = 'rgba(245,246,250,0.75)';
      for (let r = 0; r < 4; r++) c.fillRect(x - 3, (r + 0.5) * PITCH_Z * u - 3, 6, 6);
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

  // the floorplan: every block lies on a lot. A cell block is one low bar per row, with the rail between two rows
  // and the straps that cross it drawn over it; a macro is one slab whose roof shows its memory array
  const plots = STOPS.map(s => footprintRect(road, s.id));
  const onPlot = (x, z, w, d) => plots.some(r => x + w / 2 > r.x0 - 1.5 && x - w / 2 < r.x1 + 1.5 && z + d / 2 > r.z0 - 1.5 && z - d / 2 < r.z1 + 1.5);
  const blocks = cityBlocks(road, plots), boxes = [];
  for (const b of blocks) {
    boxes.push({ x: b.x, y: 0.025, z: b.z, w: b.w, h: 0.05, d: b.d, c: LOT });
    if (b.kind === 'cells') {
      const south = b.z + b.d / 2 + INSET_Z, west = b.x - b.w / 2 - INSET_X;   // the rail and the strap the block starts from
      for (let r = 0; r < b.rows; r++) boxes.push({ x: b.x, y: 0.05 + b.h / 2, z: south - (r + 0.5) * PITCH_Z, w: b.w - 0.2, h: b.h, d: PITCH_Z - 0.3, c: BLOCK, l: r % 2 ? 0.025 : -0.01 });
      for (let r = 1; r < b.rows; r++) boxes.push({ x: b.x, y: 0.05 + 0.03, z: south - r * PITCH_Z, w: b.w, h: 0.06, d: 0.1, c: BLOCK, l: -0.14 });
      for (let k = 1; k < b.cols; k++) boxes.push({ x: west + k * PITCH_X, y: 0.05 + b.h + 0.012, z: b.z, w: 0.13, h: 0.024, d: b.d - 0.1, c: BLOCK, l: 0.09 });
    }
    if (b.kind === 'macro') {
      // a guard ring round the memory
      const w = b.w - 0.3, d = b.d - 0.3;
      for (const s of [-1, 1]) {
        boxes.push({ x: b.x, y: 0.05 + 0.05, z: b.z + s * (d / 2 + 0.07), w: w + 0.24, h: 0.1, d: 0.07, c: WALL, l: -0.08 });
        boxes.push({ x: b.x + s * (w / 2 + 0.07), y: 0.05 + 0.05, z: b.z, w: 0.07, h: 0.1, d: d + 0.24, c: WALL, l: -0.08 });
      }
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
    const ink = 'rgba(58,92,72,';
    c.fillStyle = '#eef3ee'; c.fillRect(0, 0, w, w);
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
    macroMesh.setColorAt(i, col.set(BLOCK).lerp(new THREE.Color(WALL), 0.35));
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

  // ---- the package as a real one
  const PX0 = x0 - PACKAGE, PX1 = x1 + PACKAGE, PZ0 = z0 - PACKAGE, PZ1 = z1 + PACKAGE, PW = PX1 - PX0, PD = PZ1 - PZ0;
  // the die lies in a cavity: a raised rim runs round the package's edge
  const rimC = new THREE.Color(P.board).offsetHSL(0, 0, 0.06).getHex(), RW = 0.75, RH = 0.42, IN = 0.12;
  g.add(fuse([[PW - 2 * IN, RW, cx, PZ0 + IN + RW / 2], [PW - 2 * IN, RW, cx, PZ1 - IN - RW / 2], [RW, PD - 2 * IN - 2 * RW, PX0 + IN + RW / 2, cz], [RW, PD - 2 * IN - 2 * RW, PX1 - IN - RW / 2, cz]]
    .map(([w, d, x, z]) => at(box(w, RH, d, rimC, 0.1), x, top + RH / 2, z))));
  // on every pad the ball its wire is bonded with, and round the pad the opening in the passivation
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 12, 8), gold, kept.length);
  const opens = new THREE.InstancedMesh(new THREE.BoxGeometry(1.52, 0.05, 1.52), mat(P.floorLine), kept.length);
  kept.forEach(([x, z], i) => { balls.setMatrixAt(i, m4.makeTranslation(x, 0.2, z)); opens.setMatrixAt(i, m4.makeTranslation(x, 0.03, z)); });
  opens.receiveShadow = true; g.add(balls, opens);
  // alignment marks in the die's four corners
  g.add(fuse([[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([sx, sz]) => {
    const X = sx < 0 ? x0 + 1.15 : x1 - 1.15, Z = sz < 0 ? z0 + 1.15 : z1 - 1.15;
    return [at(box(1.3, 0.05, 0.2, P.gold, 0), X - sx * 0.55, 0.03, Z), at(box(0.2, 0.05, 1.3, P.gold, 0), X, 0.03, Z - sz * 0.55)];
  }), gold));
  // the marking, where the package's east ledge has no fingers on it
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.75), new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.9, map: canvasTex(512, 384, (c, w) => {
    c.clearRect(0, 0, w, 384); c.fillStyle = 'rgba(214,220,232,0.9)'; c.textBaseline = 'alphabetic';
    c.beginPath(); c.arc(40, 40, 22, 0, Math.PI * 2); c.fill();                     // the dimple that marks pin 1
    c.font = '600 68px "IBM Plex Mono"'; c.fillText('ERIC CHIU', 30, 170);
    c.font = '500 50px "IBM Plex Mono"'; c.fillStyle = 'rgba(214,220,232,0.72)'; c.fillText('CHIP FLOW', 30, 250); c.fillText('07 STAGES · 2026', 30, 325);
  }) }));
  mark.rotation.x = -Math.PI / 2; g.add(at(mark, x1 + 2.95, top + 0.012, MARK_Z));

  // ---- the board the package is soldered to
  const BY = -1.2;   // the board's top face
  const pcb = at(box(PW + 2 * BOARD_REACH, 0.1, PD + 2 * BOARD_REACH, BOARD, 0.35), cx, BY - 0.05, cz); pcb.castShadow = false; table.add(pcb);
  // leads all round, evenly: out of the package's side, down, and a foot soldered to a land
  const leads = [], even = (a, b) => { const n = Math.round((b - a) / 1.5); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
  for (const x of even(PX0 + 2.6, PX1 - 2.6)) leads.push({ x, z: PZ0, dx: 0, dz: -1, t: x - cx }, { x, z: PZ1, dx: 0, dz: 1, t: x - cx });
  for (const z of even(PZ0 + 2.6, PZ1 - 2.6)) leads.push({ x: PX0, z, dx: -1, dz: 0, t: z - cz }, { x: PX1, z, dx: 1, dz: 0, t: z - cz });
  const LW = 0.62, LY = -0.62;   // a lead's width, and the height it leaves the package at
  const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(TIN, { roughness: 0.4, metalness: 0.55 }), leads.length * 3);
  const lands = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), gold, leads.length);
  // a box lying along a lead: its centre this far out from the package's side, this long, this high
  const put = (mesh, i, l, out, y, len, h, wide = LW) => mesh.setMatrixAt(i, m4.compose(v3.set(l.x + l.dx * out, y, l.z + l.dz * out), q.identity(), s3.set(l.dx ? len : wide, h, l.dx ? wide : len)));
  leads.forEach((l, i) => {
    put(legs, i * 3, l, 0.36, LY, 0.72, 0.1); put(legs, i * 3 + 1, l, 0.76, (LY + BY + 0.07) / 2, 0.1, LY - BY + 0.03); put(legs, i * 3 + 2, l, 1.3, BY + 0.07, 1.1, 0.1);
    put(lands, i, l, 1.36, BY + 0.012, 1.5, 0.024, 0.86);
  });
  legs.castShadow = legs.receiveShadow = true; lands.receiveShadow = true; table.add(legs, lands);
  // a trace from every land: straight out, a 45-degree jog away from the middle of its side, straight on to a via
  const fan = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.02, 0.17), mat(TRACE), leads.length * 3);
  const ends = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 14), gold, leads.length);
  const run = (i, ax, az, bx, bz) => fan.setMatrixAt(i, m4.compose(v3.set((ax + bx) / 2, BY + 0.011, (az + bz) / 2), q.setFromAxisAngle(up, Math.atan2(-(bz - az), bx - ax)), s3.set(Math.hypot(bx - ax, bz - az) + 0.17, 1, 1)));
  leads.forEach((l, i) => {
    const lat = Math.max(-5.6, Math.min(5.6, l.t * 0.12)), ux = l.dz ? 1 : 0, uz = l.dx ? 1 : 0;   // (ux, uz): along the package's side
    const a = [l.x + l.dx * 2.05, l.z + l.dz * 2.05], b = [a[0] + l.dx * 0.9, a[1] + l.dz * 0.9];
    const c = [b[0] + l.dx * Math.abs(lat) + ux * lat, b[1] + l.dz * Math.abs(lat) + uz * lat], rest = REACH - 2.05 - 0.9 - Math.abs(lat) - 1.3;
    const d = [c[0] + l.dx * rest, c[1] + l.dz * rest];
    run(i * 3, ...a, ...b); run(i * 3 + 1, ...b, ...c); run(i * 3 + 2, ...c, ...d);
    ends.setMatrixAt(i, m4.makeTranslation(d[0], BY + 0.016, d[1]));
  });
  fan.receiveShadow = true; table.add(fan, ends);
  // silkscreen: the package's outline, and a dot at pin 1
  const O = 2.25;
  const silk = fuse([[PW + 2 * O, 0.1, cx, PZ0 - O], [PW + 2 * O, 0.1, cx, PZ1 + O], [0.1, PD + 2 * O, PX0 - O, cz], [0.1, PD + 2 * O, PX1 + O, cz]].map(([w, d, x, z]) => at(box(w, 0.02, d, SILK, 0), x, BY + 0.013, z))
    .concat(at(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 20), mat(SILK)), PX0 - O - 0.9, BY + 0.013, PZ1 + O + 0.9)));
  silk.castShadow = false; table.add(silk);
  return g;
}

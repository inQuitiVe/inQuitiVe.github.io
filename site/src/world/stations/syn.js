// ④ Synthesis: a cell library and a mapper. The RTL goes into the mapper on a sheet of paper, and the board at the far
// end shows what a synthesis tool does with it, in the tool's own three steps. Translate: the logic is drawn in gates
// of no library, wired from the first (GENERIC in lib/thought.js). Optimise: the gate that builds p ^ q a second time
// is struck out and its load taken to the first. Map: a cell from the library's shelves comes down the belt for each
// gate that is left. What stands at the end is the netlist of lib/thought.js, as the thought bubble draws it.
import { stageById } from '../../lib/content.js';
import { NETLIST, SCHEMATIC, GENERIC, GENERIC_SCHEMATIC, RTL_LINES } from '../../lib/thought.js';
import { createDemo } from './demo.js';
import { plot, fuse, tint, ownMat, screen, signPlate, trim, traces, leads, fins, gold, put, seg, ease, PLOT_Y } from './parts.js';

const W = 9, D = 6;
const SHELF = ['DFF', 'XOR2', 'OR2', 'AND2'];   // the library, bottom shelf first
const PIC = { w: 420, h: 270 };                // the schematic's drawing units: the thought bubble's picture
const GHOST = 0xb9b5ab;                        // a gate that is not yet any library's cell
// when each step runs, as parts of the demonstration: the sheet goes in first and comes back last
const STEP = { sheet: [0.02, 0.1], translate: [0.1, 0.4], optimise: [0.42, 0.6], map: 0.52, back: 0.92 };

// A cell as a schematic draws it, cut from a slab w wide, h tall and d thick, inputs on the left: the parts of one,
// all about the same origin.
function cellParts(kit, type, w, h, d, color) {
  const { THREE } = kit, x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
  const slab = (shape, depth, c, z = 0) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 });
    geo.translate(0, 0, z - depth / 2);
    return new THREE.Mesh(geo, kit.mat(c));
  };
  const s = new THREE.Shape(), parts = [];
  if (type === 'AND2') {
    s.moveTo(x0, y0); s.lineTo(x1 - h / 2, y0); s.absarc(x1 - h / 2, 0, h / 2, -Math.PI / 2, Math.PI / 2, false); s.lineTo(x0, y1); s.closePath();
  } else if (type === 'DFF') {
    s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath();
    const t = new THREE.Shape(), ty = y0 + h * 0.24, k = Math.min(w, h) * 0.22;   // the wedge at the clock input
    t.moveTo(x0, ty - k); t.lineTo(x0 + k * 1.2, ty); t.lineTo(x0, ty + k); t.closePath();
    parts.push(slab(t, 0.02, kit.P.dark, d / 2 + 0.01));
  } else {
    const b = type === 'XOR2' ? x0 + w * 0.16 : x0;   // an XOR is an OR standing behind a second curved line
    s.moveTo(b, y0); s.quadraticCurveTo(b + w * 0.6, y0, x1, 0); s.quadraticCurveTo(b + w * 0.6, y1, b, y1); s.quadraticCurveTo(b + w * 0.2, 0, b, y0);
    if (type === 'XOR2') {
      const a = new THREE.Shape(), t = w * 0.08;
      a.moveTo(x0, y0); a.quadraticCurveTo(x0 + w * 0.2, 0, x0, y1); a.lineTo(x0 + t, y1); a.quadraticCurveTo(x0 + w * 0.2 + t, 0, x0 + t, y0); a.closePath();
      parts.push(slab(a, d, color));
    }
  }
  parts.push(slab(s, d, color));
  return parts;
}

export function build(kit) {
  const { THREE, P, box, at } = kit;
  const A = kit.hex(stageById('syn').color);
  const g = new THREE.Group(), y0 = PLOT_Y, still = [plot(kit, W, D)];
  const band = (w, d, y, x, z) => { const t = trim(kit, w, d, y); t.position.x = x; t.position.z = z; return t; };

  // the library: four shelves, a kind of cell on each
  const rx = -3.55, rz = -4.3, rw = 1.7, rh = 3.6, rd = 0.8, cw = 0.42, ch = 0.34, cd = 0.3;
  const shelfY = i => y0 + 0.3 + i * 0.84;
  still.push(at(box(rw, rh, 0.08, P.bld, 0.02), rx, y0 + rh / 2, rz - rd / 2 + 0.04));
  for (const s of [-1, 1]) still.push(at(box(0.1, rh, rd, P.bld2, 0.02), rx + s * (rw / 2 - 0.05), y0 + rh / 2, rz));
  still.push(at(box(rw + 0.14, 0.12, rd + 0.14, P.roof, 0.03), rx, y0 + rh + 0.06, rz));
  SHELF.forEach((type, i) => {
    still.push(at(box(rw - 0.1, 0.08, rd, P.bld2, 0.02), rx, shelfY(i), rz));
    for (const k of [-1, 0, 1]) for (const p of cellParts(kit, type, cw, ch, cd, tint(A, 0.25))) still.push(at(p, rx + k * 0.5, shelfY(i) + 0.06 + ch / 2, rz + 0.1));
  });

  // the mapper
  const mx = -1.15, mz = -4.0, mw = 2.4, mh = 2.7, md = 2.4, front = mz + md / 2, left = mx - mw / 2, right = mx + mw / 2;
  still.push(at(box(mw, mh, md, P.bld), mx, y0 + mh / 2, mz));
  still.push(band(mw, md, y0 + 0.1, mx, mz), band(mw, md, y0 + mh - 0.1, mx, mz));
  still.push(at(box(mw + 0.3, 0.2, md + 0.3, P.roof, 0.05), mx, y0 + mh + 0.1, mz));
  still.push(at(box(1.2, 0.12, 0.06, P.dark, 0), mx, y0 + 1.14, front + 0.01));                                        // where the sheet goes in
  for (let i = 0; i < 3; i++) still.push(at(box(1.5, 0.07, 0.05, P.bld2, 0), mx, y0 + 1.6 + i * 0.16, front + 0.02));  // a vent
  still.push(at(box(0.08, 0.7, 1.0, P.dark, 0), left - 0.01, y0 + 1.9, mz));                                           // where cells go in
  still.push(at(box(0.08, 0.5, 0.75, P.dark, 0), right + 0.01, y0 + 0.9, -3.0));                                       // where they come out
  g.add(at(signPlate(kit, 'SYN', A), mx, y0 + mh - 0.5, front + 0.07));

  // the tray in front of it, and the sheet of RTL
  const tz = -2.25, trayTop = y0 + 1.06;
  still.push(at(box(1.3, 0.08, 1.0, P.bld2, 0.03), mx, trayTop - 0.04, tz));
  still.push(at(box(0.22, trayTop - 0.08 - y0, 0.22, P.bld2, 0.03), mx, y0 + (trayTop - 0.08 - y0) / 2, tz));
  const sheet = screen(kit, 1.05, 0.72, (c, w, h) => {
    c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
    c.font = '500 32px "IBM Plex Mono", monospace'; c.textBaseline = 'middle';
    RTL_LINES.forEach((ln, i) => {
      let x = 26;
      for (const word of ln.split(/(always_ff|posedge|else|if)/)) { c.fillStyle = /^(always_ff|posedge|else|if)$/.test(word) ? kit.css(A) : P.ink; c.fillText(word, x, h / 2 + (i - 1.5) * 64); x += c.measureText(word).width; }
    });
  }, 512);
  sheet.rotation.x = -Math.PI / 2; g.add(sheet);
  const sheetAt = k => sheet.position.set(mx, trayTop + 0.012, tz + 0.04 - k);

  // the belt out of the mapper: one of each cell rides at the back, the cells for the board come down the front
  const b0 = right, b1 = 2.3, beltZ = -3.35, beltTop = y0 + 0.62, lane = { back: -3.72, front: -3.0 }, flat = -Math.PI / 2;
  still.push(at(box(b1 - b0, 0.3, 1.36, P.metal, 0.05), (b0 + b1) / 2, beltTop - 0.15, beltZ));
  still.push(at(box(0.12, 0.36, 1.44, P.bld2, 0.03), b1, beltTop - 0.15, beltZ));
  for (const x of [b0 + 0.35, b1 - 0.25]) still.push(at(box(0.16, beltTop - 0.3 - y0, 1.1, P.bld2, 0.02), x, y0 + (beltTop - 0.3 - y0) / 2, beltZ));
  ['AND2', 'OR2', 'XOR2', 'DFF'].forEach((type, i) => {
    for (const p of cellParts(kit, type, cw, ch, 0.2, tint(A, 0.25))) { p.rotation.x = flat; still.push(at(p, b0 + 0.45 + i * 0.5, beltTop + 0.1, lane.back)); }
  });
  const PITCH = 0.3, marks = [];
  for (let x = b0 + 0.1; x < b1 - 0.45; x += PITCH) marks.push(at(box(0.05, 0.02, 1.3, 0xb0aa9e, 0), x, beltTop + 0.01, beltZ));
  const stripes = fuse(kit, marks); stripes.castShadow = false; g.add(stripes);

  // the board: the schematic's own coordinates, on a panel that leans back
  const B = new THREE.Vector3(2.42, y0 + 2.9, -5.1), tilt = -0.14, bw = 4.0, bh = bw * PIC.h / PIC.w, k = bw / PIC.w;
  const lean = new THREE.Euler(tilt, 0, 0);
  const local = (x, y) => [(x - PIC.w / 2) * k, (PIC.h / 2 - y) * k];
  const onBoard = (x, y, z) => new THREE.Vector3(...local(x, y), z).applyEuler(lean).add(B);
  const frame = box(bw + 0.26, bh + 0.26, 0.12, P.bld2, 0.04);
  frame.position.copy(onBoard(PIC.w / 2, PIC.h / 2, -0.07)); frame.rotation.x = tilt; still.push(frame);
  for (const s of [-1, 1]) { const h = B.y - bh / 2 - y0 + 0.3; still.push(at(box(0.16, h, 0.16, P.bld2, 0.03), B.x + s * 1.6, y0 + h / 2, B.z - 0.16)); }
  const face = screen(kit, bw, bh, (c, w, h) => {
    const u = w / PIC.w;
    c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
    c.fillStyle = P.ink; c.font = `600 ${Math.round(24 * u)}px "IBM Plex Mono", monospace`; c.textBaseline = 'middle';
    for (const [name, [x, y]] of Object.entries(SCHEMATIC.ports)) {
      const out = NETLIST.outputs.includes(name);   // an output's name sits over the end of its wire
      c.textAlign = 'right'; c.fillText(name, (out ? x + 2 : x - 6) * u, (out ? y - 18 : y) * u);
    }
  });
  face.position.copy(onBoard(PIC.w / 2, PIC.h / 2, 0)); face.rotation.x = tilt; g.add(face);

  // what ties it into the die: a heat sink on the mapper, leads at its foot, a bus of
  // traces from the library to the mapper and another from the belt's end out to the lot's edge
  still.push(...put(fins(kit, 1.5, 1.5, 0.28, 9), mx, y0 + mh + 0.2, mz - 0.2));
  for (const s of [-1, 1]) still.push(at(box(0.06, 0.34, 1.5, P.bld2, 0), mx + s * 0.9, y0 + mh + 0.37, mz - 0.2));
  for (let i = 0; i < 4; i++) still.push(at(box(0.1, 0.1, 0.04, i ? P.dark : A, 0.02), right - 0.3 - i * 0.2, y0 + 0.42, front + 0.02));   // its lamps
  for (let i = 0; i < 4; i++) still.push(at(box(0.34, 0.09, 0.03, tint(A, 0.1 + 0.2 * i), 0), rx - rw / 2 - 0.02, shelfY(i) + 0.3, rz + rd / 2 - 0.02));   // a tag on each shelf
  for (const x of [b0 + 0.9, b0 + 1.9]) for (const z of [-0.74, 0.74]) still.push(at(box(0.07, 0.26, 0.07, P.dark, 0), x, beltTop + 0.1, beltZ + z));
  for (const z of [-0.74, 0.74]) still.push(at(box(b1 - b0 - 0.3, 0.05, 0.05, P.dark, 0), (b0 + b1) / 2, beltTop + 0.22, beltZ + z));          // the belt's rails
  const bus = (i, pts) => pts.map(([x, z, dx = 0, dz = 0]) => [x + dx * i * 0.16, z + dz * i * 0.16]);
  g.add(gold(kit, [
    ...put(leads(kit, 0.8, 3), mx - 0.75, y0, front), ...put(leads(kit, 0.8, 3), mx + 0.75, y0, front),
    ...traces(kit, [0, 1, 2].flatMap(i => [
      bus(i, [[rx - 0.2, rz + rd / 2 + 0.05, 1, 0], [rx - 0.2, -3.2, 1, 1], [left, -3.2, 0, 1]]),
      bus(i, [[b1 + 0.1, beltZ - 0.2, 0, 1], [3.5, beltZ - 0.2, 1, 1], [3.5, -1.2, 1, 0]]),
    ])),
  ]));
  g.add(fuse(kit, still));

  // its wires: every line of the two drawings, as bars of one instanced mesh. A line both drawings have is there
  // from translation on; one only the first has goes when the logic is optimised, and one only the second has comes then.
  const T = 0.045, bars = [];
  const runs = S => S.wires.flatMap(w => w.lines.flatMap(l => l.slice(1).map((q, i) => [l[i], q])));
  const dots = S => S.wires.flatMap(w => w.dots.map(d => [d, d]));
  const tag = b => JSON.stringify(b), has = (list, b) => list.some(x => tag(x) === tag(b));
  const first = [...runs(GENERIC_SCHEMATIC), ...dots(GENERIC_SCHEMATIC)], last = [...runs(SCHEMATIC), ...dots(SCHEMATIC)];
  for (const b of first) bars.push({ a: local(...b[0]), b: local(...b[1]), dot: b[0] === b[1], when: has(last, b) ? 'both' : 'first' });
  for (const b of last) if (!has(first, b)) bars.push({ a: local(...b[0]), b: local(...b[1]), dot: b[0] === b[1], when: 'last' });
  const wires = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(P.ink), bars.length);
  wires.position.copy(B); wires.rotation.x = tilt; wires.castShadow = false; g.add(wires);
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), S3 = new THREE.Vector3(), Q0 = new THREE.Quaternion();
  // bar i from (x0, y0) to (x1, y1), at `thick` of its full thickness; 0 puts it away
  const bar = (i, x0, y0, x1, y1, thick, dot) => {
    const t = (dot ? 0.11 : T) * thick;
    if (thick <= 0) S3.setScalar(1e-5); else S3.set(Math.abs(x1 - x0) + t, Math.abs(y1 - y0) + t, dot ? 0.04 : 0.03);
    wires.setMatrixAt(i, M.compose(V.set((x0 + x1) / 2, (y0 + y1) / 2, dot ? 0.035 : 0.03), Q0, S3));
  };

  // the gates as they are first drawn, of no library: thin and grey, one where each cell will stand, and x3
  const edge = [local(44, 0)[0], local(PIC.w, 0)[0]];   // the drawing is unrolled from its inputs to its outputs
  const ghosts = GENERIC.cells.map(({ id, type }) => {
    const sc = GENERIC_SCHEMATIC.cells[id], spare = !SCHEMATIC.cells[id];
    const parts = cellParts(kit, type, sc.w * k, sc.h * k, 0.05, GHOST), m = spare ? kit.fuse(parts, ownMat(kit, GHOST)) : fuse(kit, parts);   // x3 changes colour
    m.position.copy(onBoard(sc.x + sc.w / 2, sc.y + sc.h / 2, 0.045)); m.rotation.x = tilt; m.castShadow = false; g.add(m);
    return { id, m, spare, x: local(sc.x, 0)[0] };
  });
  const grey = new THREE.Color(GHOST), struck = new THREE.Color(P.bad);

  // the six cells of the netlist, in its order: off a shelf, into the mapper, down the belt, up onto its gate on the board
  const stock = Object.fromEntries(SHELF.map((t, i) => [t, new THREE.Vector3(rx + 0.5, shelfY(i) + 0.06 + ch / 2, rz + 0.3)]));
  const inlet = new THREE.Vector3(left, y0 + 1.9, mz), outlet = new THREE.Vector3(right + 0.3, beltTop + 0.08, lane.front), end = new THREE.Vector3(b1 - 0.35, beltTop + 0.08, lane.front);
  const LEN = 0.22;   // how long a cell is on its way, and 0.04 between one cell and the next: the last lands at 0.94
  const cells = NETLIST.cells.map(({ id, type }, j) => {
    const sc = SCHEMATIC.cells[id], m = fuse(kit, cellParts(kit, type, sc.w * k, sc.h * k, 0.14, A));
    g.add(m);
    return { id, m, type, home: onBoard(sc.x + sc.w / 2, sc.y + sc.h / 2, 0.1), from: stock[type], a: STEP.map + 0.04 * j, placed: false };
  });

  let gates = 0, wired = false;
  const pose = u => {
    if (u < STEP.sheet[1]) { sheet.visible = true; sheet.scale.setScalar(1); sheetAt(ease(seg(u, ...STEP.sheet))); }
    else if (u < STEP.back) sheet.visible = false;
    else { const r = ease(seg(u, STEP.back, 1)); sheet.visible = r > 0; sheet.scale.setScalar(Math.max(r, 0.001)); sheetAt(0); }
    // translate: the drawing comes from the left, lines growing and each gate standing up as the edge passes it
    const f = edge[0] + (edge[1] - edge[0]) * seg(u, ...STEP.translate);
    // optimise: x3 is marked, then goes, and its lines with it; then the line that takes its place comes down from n1
    const o = seg(u, ...STEP.optimise), gone = ease(seg(o, 0.45, 0.8)), come = ease(seg(o, 0.65, 1));
    bars.forEach(({ a, b, dot, when }, i) => {
      if (when === 'last') return bar(i, a[0], a[1], a[0] + (b[0] - a[0]) * come, a[1] + (b[1] - a[1]) * come, come > 0 ? 1 : 0, dot);
      const x0 = Math.min(a[0], b[0]), x1 = Math.min(Math.max(a[0], b[0]), f);
      bar(i, x0, a[1], x1, b[1], f > x0 ? (when === 'first' ? 1 - gone : 1) : 0, dot);
    });
    wires.instanceMatrix.needsUpdate = true;
    for (const c of cells) {
      const t = (u - c.a) / LEN, m = c.m;
      c.placed = t >= 1;
      m.visible = t > 0 && !(t >= 0.3 && t < 0.4);   // out of sight while it is inside the mapper
      if (t >= 1) { m.position.copy(c.home); m.rotation.x = tilt; }
      else if (t < 0.3) { m.position.lerpVectors(c.from, inlet, ease(t / 0.3)); m.rotation.x = 0; }
      else if (t < 0.75) { m.position.lerpVectors(outlet, end, seg(t, 0.4, 0.75)); m.rotation.x = flat; }
      else { const q = ease(seg(t, 0.75, 1)); m.position.lerpVectors(end, c.home, q); m.position.y += Math.sin(q * Math.PI) * 0.7; m.rotation.x = flat + (tilt - flat) * q; }
    }
    gates = 0;
    for (const gh of ghosts) {
      const up = ease(seg(f, gh.x, gh.x + 0.3)) * (gh.spare ? 1 - gone : 1);
      gh.m.visible = up > 0 && !cells.find(c => c.id === gh.id)?.placed;   // a cell stands on it once it is mapped
      gh.m.scale.setScalar(Math.max(up, 0.001));
      if (gh.spare) gh.m.material.color.lerpColors(grey, struck, seg(o, 0, 0.2));
      if (gh.m.visible) gates++;
    }
    wired = u >= STEP.optimise[1];
    stripes.position.x = u >= 1 ? 0 : (seg(u, STEP.map, 0.96) * 6 * PITCH) % PITCH;
  };
  const demo = createDemo(pose);
  wires.computeBoundingSphere();   // of the finished drawing: the bars move, the board they are on does not
  // what stands on the board: the cells that have been mapped (the tests compare them with the netlist), whether the
  // wiring is the optimised netlist's yet, and how many gates still wait for a cell
  const state = () => ({ cells: cells.filter(c => c.placed).map(c => c.type), wired, gates });
  return { group: g, height: y0 + 4.5, playDemo: demo.playDemo, update: demo.update, reset: demo.reset, state };
}

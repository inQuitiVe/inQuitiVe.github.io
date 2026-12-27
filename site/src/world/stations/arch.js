// ① Architecture: an open studio. Its star is the whiteboard that faces the road, with the block diagram of the unit
// in lib/thought.js on it, as the thought bubble draws it (world/textures.js, DRAW.arch): a and b into a multiplier,
// the product into an adder, the sum into a register that feeds the adder again. Demo: the three blocks go up one by
// one, the arrows are drawn, and the feedback line lights up.
import { stageById, toolsAt } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, pedestal, ownMat, fuse, screen, signPlate, trim, seg, ease, traces, leads, fins, gold, put, PLOT_Y } from './parts.js';

const W = 9, D = 7;
const PIC = { w: 420, y0: 40, y1: 246 };   // the part of the bubble's picture the board shows, in its drawing units
// The diagram, in the picture's units. Each set of arrows starts from one line and is drawn along one axis.
const BLOCKS = [{ name: '×', x: 102, y: 128, w: 60, h: 72 }, { name: '+', x: 202, y: 128, r: 30 }, { name: 'acc', x: 310, y: 128, w: 80, h: 72 }];
const ARROWS = [
  { axis: 'x', runs: [[[36, 110], [70, 110]], [[36, 146], [70, 146]]] },   // a, b into the multiplier
  { axis: 'x', runs: [[[132, 128], [170, 128]]] },                         // the product
  { axis: 'x', runs: [[[232, 128], [268, 128]]] },                         // the sum
  { axis: 'x', runs: [[[350, 128], [408, 128]]] },                         // acc, out
  { axis: 'y', runs: [[[310, 200], [310, 166]]] },                         // en
];
const FEEDBACK = [
  { axis: 'y', runs: [[[378, 128], [378, 64]]], dot: true, head: false },
  { axis: 'x', runs: [[[378, 64], [202, 64]]], head: false },
  { axis: 'y', runs: [[[202, 64], [202, 96]]] },
];

export function build(kit) {
  const { THREE, P, box, at } = kit;
  const A = kit.hex(stageById('arch').color);
  const g = new THREE.Group(), y0 = PLOT_Y, still = [plot(kit, W, D)];

  // the studio: a floor, a back wall, two columns and a flat roof that stops short of the board
  const bx = -0.5, bw = 6.2, k = bw / PIC.w, bh = (PIC.y1 - PIC.y0) * k, roofY = y0 + 4.62;
  still.push(at(box(7.8, 0.12, 4.3, P.bld2, 0.03), bx, y0 + 0.06, -4.75));
  still.push(at(box(7.6, roofY - y0, 0.16, P.bld), bx, y0 + (roofY - y0) / 2, -6.8));
  for (const s of [-1, 1]) still.push(at(box(0.3, roofY - y0, 0.3, P.bld, 0.04), bx + s * 3.6, y0 + (roofY - y0) / 2, -5.3));
  still.push(at(box(7.9, 0.24, 2.0, P.roof, 0.05), bx, roofY + 0.12, -6.0));
  const eave = trim(kit, 7.9, 2.0, roofY - 0.08); eave.position.x = bx; eave.position.z = -6.0; still.push(eave);
  // its name, on a board that stands on the roof's front edge
  still.push(at(box(2.2, 0.8, 0.14, P.bld2, 0.03), bx, roofY + 0.24 + 0.4, -5.1));
  g.add(at(signPlate(kit, 'ARCH', A), bx, roofY + 0.24 + 0.4, -5.1 + 0.12));

  // a desk and a stool, front left
  const dx = -3.1, dz = -2.1;
  still.push(at(box(1.7, 0.08, 0.9, P.bld2, 0.03), dx, y0 + 0.86, dz));
  for (const s of [-1, 1]) still.push(at(box(0.08, 0.82, 0.8, P.bld, 0.02), dx + s * 0.75, y0 + 0.41, dz));
  still.push(at(box(0.7, 0.015, 0.5, P.paper, 0), dx - 0.2, y0 + 0.91, dz));
  const cyl = (r, h, color) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 16), kit.mat(color));
  still.push(at(cyl(0.09, 0.22, A), dx + 0.5, y0 + 1.01, dz - 0.2));
  still.push(at(cyl(0.24, 0.1, P.bld2), dx, y0 + 0.55, dz + 0.95), at(cyl(0.05, 0.5, P.dark), dx, y0 + 0.25, dz + 0.95));
  // what ties it into the die: a heat sink on the roof, leads along the floor's front edge, and two buses of traces
  // that run from the desk and from the tool stand up to the floor
  still.push(...put(fins(kit, 3.2, 1.1, 0.24, 15), bx + 1.9, roofY + 0.24, -6.15), ...put(fins(kit, 1.6, 1.1, 0.24, 8), bx - 2.6, roofY + 0.24, -6.15));
  const bus = (i, pts) => pts.map(([x, z, dx = 0, dz = 0]) => [x + dx * i * 0.16, z + dz * i * 0.16]);
  g.add(gold(kit, [
    ...put(leads(kit, 7.2, 14), bx, y0, -2.6),
    ...traces(kit, [0, 1, 2].flatMap(i => [
      bus(i, [[dx + 1.0, dz - 0.15, 0, 1], [-1.4, dz - 0.15, 1, 1], [-1.4, -2.75, 1, 0]]),
      bus(i, [[2.7, -0.95, 0, 1], [1.6, -0.95, -1, 1], [1.6, -2.75, -1, 0]]),
    ])),
  ]));
  g.add(fuse(kit, still));

  // the board, leaning back a little. Everything on it is placed in the picture's coordinates
  const board = new THREE.Group();
  board.position.set(bx, y0 + 0.95 + bh / 2, -4.8); board.rotation.x = -0.12; g.add(board);
  const local = (x, y) => [(x - PIC.w / 2) * k, ((PIC.y0 + PIC.y1) / 2 - y) * k];
  board.add(fuse(kit, [at(box(bw + 0.3, bh + 0.3, 0.12, P.bld2, 0.04), 0, 0, -0.07), at(box(bw * 0.7, 0.07, 0.24, P.bld2, 0.02), 0, -bh / 2 - 0.12, 0.1)]));
  const lettering = (c, u, size = 24) => { c.fillStyle = P.ink; c.font = `600 ${Math.round(size * u)}px "IBM Plex Mono", monospace`; };
  board.add(screen(kit, bw, bh, (c, w, h) => {
    const u = w / PIC.w, Y = y => (y - PIC.y0) * u;
    c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
    lettering(c, u);
    c.fillText('a', 14 * u, Y(118)); c.fillText('b', 14 * u, Y(154));
    c.textAlign = 'center'; c.fillText('en', 310 * u, Y(226));
  }, 160));

  // lines on the board: bars, an arrow head where a run ends, a dot where one branches off
  const T = 0.05, LIFT = 0.03;
  const headGeo = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-0.2, 0.09), new THREE.Vector2(-0.2, -0.09)]), { depth: 0.03, bevelEnabled: false });
  headGeo.translate(0, 0, -0.015);
  const strokes = ({ axis, runs, head = true, dot = false }, color, material) => {
    const [ax, ay] = local(...runs[0][0]), parts = [];
    for (const [p, q] of runs) {
      const [px, py] = local(...p), [qx, qy] = local(...q), len = Math.hypot(qx - px, qy - py), ux = (qx - px) / len, uy = (qy - py) / len;
      const ex = qx - (head ? ux * 0.12 : 0), ey = qy - (head ? uy * 0.12 : 0);   // the bar stops inside the head
      parts.push(at(box(Math.abs(ex - px) + T, Math.abs(ey - py) + T, 0.03, color, 0), (px + ex) / 2 - ax, (py + ey) / 2 - ay, 0));
      if (head) { const m = new THREE.Mesh(headGeo, kit.mat(color)); m.rotation.z = Math.atan2(uy, ux); parts.push(at(m, qx - ax, qy - ay, 0)); }
      if (dot) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 18), kit.mat(color)); m.rotation.x = Math.PI / 2; parts.push(at(m, px - ax, py - ay, 0)); }
    }
    const m = material ? kit.fuse(parts, material) : fuse(kit, parts);
    m.position.set(ax, ay, LIFT); m.castShadow = false; m.userData.axis = axis; board.add(m);
    return m;
  };
  const arrows = ARROWS.map(a => strokes(a, P.ink));
  const hot = ownMat(kit, 0xffffff, { vertexColors: true, emissive: new THREE.Color(A), emissiveIntensity: 0 });
  const loop = FEEDBACK.map(f => strokes(f, A, hot));
  const grow = (m, v) => { m.visible = v > 0; m.scale[m.userData.axis] = Math.max(v, 0.001); };

  // the three blocks: a slab with a drawn face. They wait on the ledge and go up to their places
  const PX = 256, B = 0.04, S = PX * k;   // S: canvas pixels to one of the picture's units
  const paper = (c, w, h) => { c.fillStyle = P.paper; c.fillRect(0, 0, w, h); c.strokeStyle = P.ink; c.lineWidth = 3 * S; c.lineCap = 'round'; c.lineJoin = 'round'; };
  const stroke = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x * S, y * S) : c.moveTo(x * S, y * S))); c.stroke(); };
  const FACE = {
    '×': c => { stroke(c, [[18, 24], [42, 48]]); stroke(c, [[42, 24], [18, 48]]); },
    '+': c => { stroke(c, [[16, 30], [44, 30]]); stroke(c, [[30, 16], [30, 44]]); },
    acc: c => { stroke(c, [[10, 72], [19, 60], [28, 72]]); lettering(c, S); c.textAlign = 'center'; c.fillText('acc', 40 * S, 44 * S); },
  };
  const ledge = -bh / 2 + 0.1;
  const blocks = BLOCKS.map(b => {
    const grp = new THREE.Group(), round = b.r !== undefined, w = (round ? 2 * b.r : b.w) * k, h = (round ? 2 * b.r : b.h) * k;
    const rim = b.name === 'acc' ? A : P.ink;
    let back, face;
    if (round) {
      back = new THREE.Mesh(new THREE.CylinderGeometry(w / 2 + B, w / 2 + B, 0.1, 40), kit.mat(rim)); back.rotation.x = Math.PI / 2; back.castShadow = true;
      const n = Math.round(w * PX);
      face = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 40), new THREE.MeshBasicMaterial({ map: kit.canvasTex(n, n, c => { paper(c, n, n); FACE[b.name](c); }), toneMapped: false }));
    } else {
      back = box(w + 2 * B, h + 2 * B, 0.1, rim, 0.02);
      face = screen(kit, w, h, (c, cw, chh) => { paper(c, cw, chh); FACE[b.name](c); }, PX);
    }
    grp.add(at(back, 0, 0, 0.06), at(face, 0, 0, 0.113));
    grp.name = b.name; grp.userData.home = local(b.x, b.y); board.add(grp);
    return grp;
  });

  if (toolsAt('arch').length) g.add(pedestal(kit, A, toolsAt('arch').length, 3.3, -0.85));

  let lit = true;
  const pose = u => {
    blocks.forEach((b, i) => {
      const v = ease(seg(u, 0.03 + i * 0.13, 0.21 + i * 0.13)), [hx, hy] = b.userData.home;
      b.visible = v > 0; b.userData.placed = v >= 1;
      b.position.set(hx, ledge + (hy - ledge) * v, 0.5 * (1 - v)); b.scale.setScalar(0.55 + 0.45 * v);
    });
    arrows.forEach((m, j) => grow(m, ease(seg(u, 0.48 + j * 0.05, 0.56 + j * 0.05))));
    loop.forEach((m, j) => grow(m, seg(u, 0.76 + j * 0.06, 0.82 + j * 0.06)));
    lit = u >= 0.94;
    hot.emissiveIntensity = 0.25 * seg(u, 0.9, 0.94) + (u < 1 ? 0.5 * Math.sin(seg(u, 0.9, 1) * Math.PI) : 0);
  };
  const demo = createDemo(pose);
  const state = () => ({ blocks: blocks.filter(b => b.userData.placed).map(b => b.name), feedback: lit });
  return { group: g, height: roofY + 1.1, playDemo: demo.playDemo, update: demo.update, reset: demo.reset, state };
}

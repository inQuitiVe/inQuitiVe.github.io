// ④ Synthesis: a converter — hopper, machine body, conveyor. Demo: code tiles drop into the hopper and rows of
// logic-gate bricks come out on the belt.
import { stageById } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, seg, ease, PLOT_Y } from './parts.js';

const W = 9, D = 6;

function codeTexture(kit, A) {
  const { P } = kit;
  return kit.canvasTex(512, 330, g => {
    g.fillStyle = P.paper; g.fillRect(0, 0, 512, 330);
    const kw = kit.css(A);
    const lines = [
      [['always_ff', kw], [' @(posedge clk)', P.ink]],
      [['  if', kw], [' (valid)', P.ink]],
      [['    acc <= acc + a*b;', P.ink]],
      [['  else', kw]],
      [["    acc <= '0;", P.ink]],
      [['assign', kw], [' y = acc[15:0];', P.ink]],
    ];
    g.font = '500 25px "IBM Plex Mono"';
    lines.forEach((ln, i) => {
      g.globalAlpha = 0.4; g.fillStyle = P.ink; g.fillText(String(i + 1), 14, 56 + i * 46); g.globalAlpha = 1;
      let x = 46;
      ln.forEach(([t, c]) => { g.fillStyle = c; g.fillText(t, x, 56 + i * 46); x += g.measureText(t).width; });
    });
  });
}

export function build(kit) {
  const { THREE, P, box, at, mat } = kit;
  const A = kit.hex(stageById('syn').color);
  const g = new THREE.Group();
  g.add(plot(kit, W, D));
  const y0 = PLOT_Y;

  // the machine and its hopper
  const bx = -1.5, bz = -3.5, bw = 4.6, bh = 2.8, bd = 3.4;
  g.add(at(box(bw, bh, bd, P.bld), bx, y0 + bh / 2, bz));
  g.add(at(box(bw + 0.06, 0.22, bd + 0.06, P.bld2, 0.03), bx, y0 + bh - 0.45, bz));
  const hopper = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 0.6, 1.4, 4, 1), mat(P.bld2));
  hopper.rotation.y = Math.PI / 4; hopper.castShadow = hopper.receiveShadow = true;
  g.add(at(hopper, bx - 0.7, y0 + bh + 0.7, bz));
  // a chimney with three puffs, clear of the hopper
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.7, 20), mat(P.roof)); stack.castShadow = true;
  g.add(at(stack, bx + 1.5, y0 + bh + 0.85, bz - 0.8), at(box(0.72, 0.16, 0.72, 0xffffff, 0.07), bx + 1.5, y0 + bh + 1.45, bz - 0.8));
  for (const [dx, dy, r] of [[0.15, 2.2, 0.3], [0.55, 2.85, 0.4], [1.05, 3.45, 0.32]]) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat(0xffffff)); puff.castShadow = true;
    g.add(at(puff, bx + 1.5 + dx, y0 + bh + dy, bz - 0.8));
  }
  const right = bx + bw / 2;
  g.add(at(box(0.06, 0.55, 1.7, P.dark, 0), right + 0.02, y0 + 0.78, -3.0)); // output slot

  // the conveyor
  const b0 = right + 0.05, b1 = 4.35, bc = (b0 + b1) / 2, bl = b1 - b0, beltTop = y0 + 0.6;
  g.add(at(box(bl, 0.3, 1.5, P.metal, 0.05), bc, y0 + 0.45, -3.0));
  for (const x of [b0 + 0.15, b1 - 0.15]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.56, 16), mat(P.bld2)); r.rotation.x = Math.PI / 2; g.add(at(r, x, y0 + 0.45, -3.0)); }
  const stripeGeo = new THREE.BoxGeometry(0.05, 0.02, 1.4), stripeMat = mat(0xb0aa9e);
  const stripes = Array.from({ length: 8 }, () => { const s = new THREE.Mesh(stripeGeo, stripeMat); g.add(at(s, 0, beltTop + 0.01, -3.0)); return s; });
  const placeStripes = off => stripes.forEach((s, i) => { s.position.x = b0 + 0.2 + ((i * bl / 8 + off) % (bl - 0.4)); });

  // logic-gate bricks: an AND-gate silhouette, in rows on the belt
  const gateGeo = new THREE.BoxGeometry(0.4, 0.3, 0.4), capGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.3, 18);
  const gm = mat(A, { roughness: 0.8 });
  const slots = [];
  for (const x of [4.0, 3.2, 2.4, 1.6]) for (const z of [-3.35, -2.65]) slots.push({ x, z });
  const gates = slots.map(s => {
    const gg = new THREE.Group();
    const b = new THREE.Mesh(gateGeo, gm), cap = new THREE.Mesh(capGeo, gm);
    cap.position.x = 0.2; b.castShadow = cap.castShadow = true; gg.add(b, cap);
    g.add(at(gg, s.x, beltTop + 0.15, s.z)); return gg;
  });

  // code tiles hovering over the hopper
  const tex = codeTexture(kit, A);
  const side = mat(P.bld2), top = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const mouth = new THREE.Vector3(bx - 0.7, y0 + bh + 1.2, bz);
  const tiles = [0, 1, 2].map(i => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.9), [side, side, top, side, side, side]);
    t.castShadow = true;
    const home = new THREE.Vector3(bx - 0.7 + i * 0.15, y0 + bh + 2.3 + i * 0.85, bz + 0.3 * i);
    t.rotation.set(-0.45 + 0.1 * i, 0.25 * i, 0.12 - 0.1 * i);
    g.add(t); return { t, home };
  });

  const pose = u => {
    tiles.forEach(({ t, home }, i) => {
      const a = 0.04 + 0.12 * i, b = a + 0.16;
      if (u < b) { const d = ease(seg(u, a, b)); t.visible = true; t.position.lerpVectors(home, mouth, d); t.scale.setScalar(1 - 0.75 * d); }
      else if (u < 0.86) t.visible = false;
      else { const r = ease(seg(u, 0.86, 1)); t.visible = r > 0; t.position.copy(home); t.scale.setScalar(Math.max(r, 0.001)); }
    });
    gates.forEach((gg, j) => {
      const k = ease(seg(u, 0.42 + 0.055 * j, 0.56 + 0.055 * j));
      gg.visible = k > 0; gg.position.x = right + 0.25 + (slots[j].x - right - 0.25) * k;
    });
    placeStripes(seg(u, 0.38, 0.95) * 4);
  };
  const demo = createDemo(pose);
  return { group: g, height: y0 + bh + 2.3 + 1.7 + 0.4, playDemo: demo.playDemo, update: demo.update, reset: demo.reset };
}

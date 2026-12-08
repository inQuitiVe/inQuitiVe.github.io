// ① Architecture: a glass design room; on its table a block diagram hovers. Demo: the blocks drop into place,
// the arrows draw themselves, and the bottleneck path lights up.
import { stageById, toolsAt } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, pedestal, ownMat, seg, ease, tint, PLOT_Y } from './parts.js';

const W = 9, D = 7;

export function build(kit) {
  const { THREE, P, box, at } = kit;
  const A = kit.hex(stageById('arch').color);
  const g = new THREE.Group();
  g.add(plot(kit, W, D));

  // the room: floor, slim columns, a roof frame, glass panes, mullions on the back wall
  const px = 8.4, pd = 5.0, pz = -4.25, ph = 2.9, y0 = PLOT_Y;
  g.add(at(box(px, 0.1, pd, P.bld2, 0.03), 0, y0 + 0.05, pz));
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    g.add(at(box(0.2, ph, 0.2, P.bld, 0.04), sx * (px / 2 - 0.1), y0 + ph / 2, pz + sz * (pd / 2 - 0.1)));
  for (const sz of [-1, 1]) g.add(at(box(px, 0.22, 0.22, P.roof, 0.04), 0, y0 + ph, pz + sz * (pd / 2 - 0.11)));
  for (const sx of [-1, 1]) g.add(at(box(0.22, 0.22, pd, P.roof, 0.04), sx * (px / 2 - 0.11), y0 + ph, pz));
  for (let x = -2.8; x <= 2.81; x += 1.4) g.add(at(box(0.06, ph, 0.06, P.bld, 0), x, y0 + ph / 2, pz - pd / 2 + 0.06));
  const glass = new THREE.MeshStandardMaterial({ color: 0xdfe7ec, roughness: 0.15, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const pane = (w, h, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); m.rotation.set(rx, ry, 0); return at(m, x, y, z); };
  g.add(pane(px - 0.2, ph, 0, y0 + ph / 2, pz - pd / 2 + 0.1), pane(px - 0.2, ph, 0, y0 + ph / 2, pz + pd / 2 - 0.1),
    pane(pd - 0.2, ph, -px / 2 + 0.1, y0 + ph / 2, pz, Math.PI / 2), pane(pd - 0.2, ph, px / 2 - 0.1, y0 + ph / 2, pz, Math.PI / 2),
    pane(px - 0.2, pd - 0.2, 0, y0 + ph + 0.05, pz, 0, -Math.PI / 2));

  // the table and the hovering plate
  g.add(at(box(3.9, 0.85, 2.7, P.bld), 0, y0 + 0.1 + 0.425, pz));
  const plateY = 1.75;
  g.add(at(box(4.1, 0.06, 3.0, P.bld2, 0.02), 0, plateY, pz));
  const top = plateY + 0.03;

  // blocks: compute array, buffer, DMA, host interface, NoC bus
  const light = tint(A, 0.55);
  const blocks = [];
  const block = (obj, x, z) => { const b = new THREE.Group(); b.add(obj); b.userData.home = { x, z }; at(b, x, top, pz + z); g.add(b); blocks.push(b); return b; };
  const pe = new THREE.Group();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) pe.add(at(box(0.32, 0.3, 0.32, A, 0.04), (i - 1) * 0.42, 0.15, (j - 1) * 0.42));
  block(pe, -1.05, -0.25);
  block(at(box(0.9, 0.3, 1.25, light, 0.05), 0, 0.15, 0), 0.45, -0.25);   // buffer
  block(at(box(0.62, 0.3, 0.5, light, 0.05), 0, 0.15, 0), 1.5, 0.75);     // DMA
  block(at(box(0.62, 0.3, 0.5, light, 0.05), 0, 0.15, 0), 1.5, -1.05);    // host interface
  block(at(box(3.5, 0.08, 0.16, light, 0.03), 0, 0.04, 0), -0.15, 1.12);  // NoC bus

  // arrows: thin bars with a tip; the two on the bottleneck path get their own material so they can light up
  const ink = kit.mat(P.dark);
  const hot = ownMat(kit, P.dark, { emissive: A, emissiveIntensity: 0 });
  const tipGeo = new THREE.ConeGeometry(0.07, 0.18, 10);
  const arrows = [];
  const arrow = (x0, z0, x1, z1, m) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const a = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.05), m);
    const tip = new THREE.Mesh(tipGeo, m); tip.rotation.z = -Math.PI / 2;
    a.add(bar, tip); a.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
    at(a, x0, top + 0.2, pz + z0); g.add(a);
    const set = k => { bar.scale.x = Math.max(k * (len - 0.18), 0.001); bar.position.x = k * (len - 0.18) / 2; tip.position.x = k * (len - 0.18) + 0.09; a.visible = k > 0; };
    arrows.push(set); return set;
  };
  arrow(1.5, 0.48, 1.0, 0.1, hot);      // DMA → buffer  (bottleneck)
  arrow(-0.02, -0.25, -0.48, -0.25, hot); // buffer → array (bottleneck)
  arrow(1.5, -0.78, 1.0, -0.55, ink);   // host → buffer
  arrow(1.15, 1.12, 1.5, 1.02, ink);    // NoC → DMA
  arrow(-1.05, 0.45, -1.05, 1.0, ink);  // array → NoC

  g.add(pedestal(kit, A, toolsAt('arch').length, 3.3, -0.85));

  const pose = u => {
    blocks.forEach((b, i) => {
      const k = ease(seg(u, 0.04 + i * 0.08, 0.22 + i * 0.08));
      b.visible = k > 0; b.position.y = top + (1 - k) * 1.3; b.scale.setScalar(0.6 + 0.4 * k);
    });
    arrows.forEach((set, j) => set(ease(seg(u, 0.5 + j * 0.05, 0.62 + j * 0.05))));
    const b = seg(u, 0.78, 0.94);
    hot.color.setHex(P.dark).lerp(new THREE.Color(A), b);
    hot.emissiveIntensity = b * (0.35 + (u < 1 ? 0.35 * Math.sin(seg(u, 0.78, 1) * Math.PI) : 0));
  };
  const demo = createDemo(pose);
  return { group: g, height: y0 + ph + 0.2, playDemo: demo.playDemo, update: demo.update, reset: demo.reset };
}

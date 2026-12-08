// Automation-tools branch: a small workshop machine. A spec sheet goes in on the left, the gear turns, and
// finished blocks come out on the belt. Demo: one run of the machine.
import { stageById } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, tint, fuse, seg, ease, PLOT_Y } from './parts.js';

const W = 7, D = 5;

export function build(kit) {
  const { THREE, P, box, at, mat } = kit;
  const A = kit.hex(stageById('auto').color);
  const g = new THREE.Group();
  const y0 = PLOT_Y;

  // the walker stands in the middle, so the machine is on the right and its belt carries the results out to the left
  const mx = 2.4, mz = -1.9, mw = 2.0, mh = 2.0, md = 1.5, face = mz + md / 2;
  const still = [plot(kit, W, D)];
  still.push(at(box(mw, mh, md, P.bld, 0.08), mx, y0 + mh / 2, mz));
  still.push(at(box(mw + 0.16, 0.2, md + 0.16, P.roof, 0.05), mx, y0 + mh + 0.1, mz));
  still.push(at(box(0.34, 0.7, 0.34, P.bld2, 0.04), mx + 0.55, y0 + mh + 0.55, mz - 0.3));        // chimney
  still.push(at(box(0.9, 0.09, 0.3, P.dark, 0.02), mx - 0.4, y0 + mh - 0.3, face + 0.02));       // the slot the spec goes into
  still.push(at(box(0.9, 0.34, 0.06, tint(A, 0.55), 0.02), mx - 0.4, y0 + 0.45, face + 0.03));   // name plate
  const b0 = -3.2, b1 = mx - mw / 2, cx = (b0 + b1) / 2, cz = mz + 0.1, cy = y0 + 0.62;
  still.push(at(box(b1 - b0, 0.12, 0.8, P.dark, 0.03), cx, cy, cz));                           // the belt
  for (const x of [b0 + 0.25, -1.1, b1 - 0.3]) still.push(at(box(0.14, cy - y0, 0.6, P.bld2, 0.02), x, y0 + (cy - y0) / 2, cz));
  // a pegboard of hand tools behind the belt: what the machine replaces
  const px = -2.05, pz = mz - md / 2 + 0.1;
  still.push(at(box(2.2, 1.5, 0.1, P.bld, 0.03), px, y0 + 1.85, pz));
  for (const [dx, h] of [[-0.75, 0.8], [-0.25, 0.6], [0.25, 0.9], [0.75, 0.5]]) {
    still.push(at(box(0.1, h, 0.06, P.metal, 0.02), px + dx, y0 + 1.85, pz + 0.08));
    still.push(at(box(0.26, 0.16, 0.07, tint(A, 0.2), 0.02), px + dx, y0 + 1.85 + h / 2, pz + 0.08));
  }
  g.add(fuse(kit, still));

  // the gear on the machine's face: a hub with eight teeth, fused into one mesh that turns
  const gear = (() => {
    const parts = [];
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 20), mat(tint(A, 0.1)));
    hub.rotation.x = Math.PI / 2; parts.push(hub);
    for (let i = 0; i < 8; i++) {
      const t = box(0.16, 0.2, 0.12, tint(A, 0.1), 0.02), a = (i / 8) * Math.PI * 2;
      t.position.set(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0); t.rotation.z = a - Math.PI / 2; parts.push(t);
    }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 12), mat(P.dark)); cap.rotation.x = Math.PI / 2; parts.push(cap);
    return at(fuse(kit, parts), mx + 0.45, y0 + 1.05, face + 0.08);
  })();
  g.add(gear);

  // the spec sheet, and the three blocks the machine makes from it
  const sheet = box(0.7, 0.03, 0.9, 0xffffff, 0);
  g.add(sheet);
  const sheetAt = k => sheet.position.set(mx - 0.4, y0 + mh - 0.22, face + 0.75 - k * 0.6);
  const blocks = [0, 1, 2].map(i => { const b = box(0.42, 0.42, 0.42, tint(A, 0.05 + i * 0.18), 0.05); g.add(b); return b; });
  const top = cy + 0.06 + 0.21, out = b1 + 0.2;

  const pose = u => {
    sheetAt(ease(seg(u, 0, 0.3)));
    gear.rotation.z = u >= 1 ? 0 : -u * Math.PI * 5;
    blocks.forEach((b, i) => {
      const k = ease(seg(u, 0.34 + i * 0.17, 0.62 + i * 0.17));
      b.visible = k > 0.02;
      b.position.set(out - k * (out + 2.85 - i * 0.62), top, cz);
      b.scale.setScalar(0.4 + 0.6 * Math.min(1, k * 3));
    });
  };
  const demo = createDemo(pose);
  return { group: g, height: y0 + mh + 0.9, playDemo: demo.playDemo, update: demo.update, reset: demo.reset };
}

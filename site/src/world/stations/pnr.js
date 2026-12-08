// ⑤ Place & Route: a grid platform under a gantry crane. Demo: the crane sets the last block in place, the M2
// and M3 metal grows across the platform, and the vias pop up where they cross.
import { stageById, toolsAt } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, pedestal, ownMat, seg, ease, PLOT_Y } from './parts.js';

const W = 9, D = 7;

export function build(kit) {
  const { THREE, P, box, at, mat } = kit;
  const A = kit.hex(stageById('pnr').color);
  const M3 = new THREE.Color(A).lerp(new THREE.Color(P.dark), 0.4).getHex();
  const g = new THREE.Group();
  g.add(plot(kit, W, D));
  const y0 = PLOT_Y;

  // platform with a placement grid
  const cx = -0.7, cz = -3.85, pw = 7.2, pd = 6.0, top = y0 + 0.3;
  g.add(at(box(pw, 0.3, pd, P.bld), cx, y0 + 0.15, cz));
  const gp = [];
  for (let x = -pw / 2 + 0.4; x < pw / 2; x += 0.8) gp.push(cx + x, top + 0.01, cz - pd / 2 + 0.1, cx + x, top + 0.01, cz + pd / 2 - 0.1);
  for (let z = -pd / 2 + 0.4; z < pd / 2; z += 0.8) gp.push(cx - pw / 2 + 0.1, top + 0.01, cz + z, cx + pw / 2 - 0.1, top + 0.01, cz + z);
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)),
    new THREE.LineBasicMaterial({ color: 0x9a9488, transparent: true, opacity: 0.35 })));

  // blocks already placed, and the one the crane brings
  for (const [dx, dz, w, h, d] of [[-2.0, -1.6, 2.2, 0.9, 1.8], [-2.2, 1.5, 1.6, 0.6, 1.4], [1.6, -1.7, 1.8, 0.7, 1.5]])
    g.add(at(box(w, h, d, P.bld2), cx + dx, top + h / 2, cz + dz));
  const tgt = { x: cx + 1.4, z: cz, w: 1.9, h: 1.0, d: 1.5 }; // under the beam
  const block = at(box(tgt.w, tgt.h, tgt.d, A), tgt.x, top + tgt.h / 2, tgt.z);
  g.add(block);

  // metal: M2 runs along x, M3 along z, a layer higher; vias where they cross
  const yM2 = top + 1.3, yM3 = top + 1.65;
  const m2 = mat(A, { roughness: 0.6 }), m3 = mat(M3, { roughness: 0.6 });
  const wire = (x0, z0, x1, z1, y, m) => {
    const alongX = z0 === z1, len = alongX ? x1 - x0 : z1 - z0;
    const w = new THREE.Mesh(new THREE.BoxGeometry(alongX ? 1 : 0.13, 0.08, alongX ? 0.13 : 1), m);
    w.castShadow = true; g.add(w);
    return k => {
      w.visible = k > 0; const l = Math.max(len * k, 0.001);
      if (alongX) { w.scale.x = l; w.position.set(cx + x0 + l / 2, y, cz + z0); } else { w.scale.z = l; w.position.set(cx + x0, y, cz + z0 + l / 2); }
    };
  };
  const wires = [
    wire(-2.8, -1.7, 2.0, -1.7, yM2, m2), wire(-3.2, 0.0, 2.9, 0.0, yM2, m2), wire(-2.6, 1.4, 2.4, 1.4, yM2, m2),
    wire(-1.2, -2.5, -1.2, 2.2, yM3, m3), wire(0.9, -2.6, 0.9, 2.0, yM3, m3), wire(2.4, -2.0, 2.4, 1.8, yM3, m3),
  ];
  const viaGeo = new THREE.CylinderGeometry(0.08, 0.08, yM3 - yM2 + 0.1, 10), viaMat = mat(0x8f8a80);
  const vias = [[-1.2, -1.7], [0.9, 0.0], [-1.2, 1.4], [2.4, 0.0], [0.9, -1.7], [2.4, 1.4]].map(([x, z]) => {
    const v = new THREE.Mesh(viaGeo, viaMat); g.add(at(v, cx + x, (yM2 + yM3) / 2, cz + z)); return v;
  });

  // gantry crane over the platform
  const beamY = top + 4.9, park = cx + 3.0, cable = ownMat(kit, P.dark);
  for (const dx of [-3.75, 3.75]) {
    g.add(at(box(0.4, beamY - y0, 0.4, P.bld2), cx + dx, y0 + (beamY - y0) / 2, cz));
    g.add(at(box(0.8, 0.12, 1.2, P.bld2, 0.03), cx + dx, y0 + 0.06, cz));
  }
  g.add(at(box(7.9, 0.45, 0.55, P.bld2), cx, beamY, cz));
  const trolley = box(0.9, 0.45, 0.9, P.bld); g.add(trolley);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 6), cable); g.add(rope);
  const hook = box(0.5, 0.16, 0.5, P.dark, 0.03); g.add(hook);
  const hookTopY = beamY - 0.7;

  g.add(pedestal(kit, A, toolsAt('pnr').length, 3.75, -0.85));

  const pose = u => {
    // trolley goes over the target, lowers the block, lets go, and returns to its park
    const go = ease(seg(u, 0, 0.14)), back = ease(seg(u, 0.4, 0.6));
    const tx = park + (tgt.x - park) * go + (park - tgt.x) * back;
    const down = ease(seg(u, 0.14, 0.32)), up = ease(seg(u, 0.32, 0.42));
    const placedY = top + tgt.h / 2, hungY = hookTopY - 0.45 - tgt.h / 2;
    const carried = u < 0.32;
    if (carried) { block.position.set(tx, hungY + (placedY - hungY) * down, tgt.z); }
    else block.position.set(tgt.x, placedY, tgt.z);
    const hookY = carried ? block.position.y + tgt.h / 2 + 0.08 : (placedY + tgt.h / 2 + 0.08) + (hookTopY - placedY - tgt.h / 2 - 0.08) * up;
    trolley.position.set(tx, beamY - 0.45, tgt.z);
    hook.position.set(tx, hookY, tgt.z);
    const ropeTop = beamY - 0.67, ropeLen = Math.max(ropeTop - hookY, 0.01);
    rope.scale.y = ropeLen; rope.position.set(tx, hookY + ropeLen / 2, tgt.z);
    wires.forEach((set, i) => set(ease(seg(u, (i < 3 ? 0.42 : 0.56) + 0.04 * (i % 3), (i < 3 ? 0.58 : 0.72) + 0.04 * (i % 3)))));
    vias.forEach((v, i) => {
      const k = seg(u, 0.72 + 0.035 * i, 0.8 + 0.035 * i);
      v.visible = k > 0; v.scale.setScalar(Math.max(k < 1 ? k * 1.25 : 1, 0.001));
    });
  };
  const demo = createDemo(pose);
  return { group: g, height: beamY + 0.4, playDemo: demo.playDemo, update: demo.update, reset: demo.reset };
}

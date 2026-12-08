// ⑦ Tape-out: a lithography stage, a wafer pedestal and the door to the fab. Demo: the photomask lowers into the
// stage, the exposure flashes, then the wafer rises and spins. (The first arrival then plays the finale.)
import { stageById } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, gable, seg, ease, PLOT_Y } from './parts.js';

const W = 9, D = 7;

export function build(kit) {
  const { THREE, P, box, at, mat } = kit;
  const A = kit.hex(stageById('tapeout').color), AC = kit.css(A);
  const g = new THREE.Group();
  g.add(plot(kit, W, D));
  const y0 = PLOT_Y;

  // lithography stage: body, lens column, mask housing
  const lx = -2.4, lz = -4.4;
  g.add(at(box(3.4, 2.4, 3.0, P.bld), lx, y0 + 1.2, lz));
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 1.6, 32), mat(P.bld2)); col.castShadow = true;
  g.add(at(col, lx, y0 + 3.2, lz));
  const houseTop = y0 + 4.9;
  g.add(at(box(2.6, 0.9, 2.2, P.bld), lx, houseTop - 0.45, lz));
  g.add(at(box(1.9, 0.04, 1.9, P.dark, 0), lx, houseTop + 0.01, lz));
  const flash = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ color: A, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  flash.rotation.x = -Math.PI / 2; g.add(at(flash, lx, y0 + 2.42, lz + 1.0));
  const maskTex = kit.canvasTex(256, 256, (c, w) => {
    c.fillStyle = P.paper; c.fillRect(0, 0, w, w);
    c.strokeStyle = AC; c.lineWidth = 4; c.strokeRect(10, 10, w - 20, w - 20);
    c.fillStyle = AC;
    for (const [x, y, a, b] of [[34, 34, 80, 60], [130, 34, 92, 30], [130, 74, 40, 70], [184, 74, 38, 70], [34, 108, 80, 36], [34, 160, 188, 14], [34, 190, 60, 32], [110, 190, 112, 32]]) c.fillRect(x, y, a, b);
  });
  const mask = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 1.7), [mat(P.bld2), mat(P.bld2), new THREE.MeshBasicMaterial({ map: maskTex, toneMapped: false }), mat(P.bld2), mat(P.bld2), mat(P.bld2)]);
  mask.castShadow = true; g.add(mask);

  // the door to the fab
  const fx = 2.55, fz = -5.6;
  g.add(at(box(3.4, 3.8, 2.4, P.bld), fx, y0 + 1.9, fz));
  g.add(at(box(3.6, 0.3, 2.6, P.bld2), fx, y0 + 3.95, fz));
  for (const dz of [-0.65, 0.65]) g.add(at(gable(kit, 3.6, 1.3, 0.8, P.roof), fx, y0 + 4.1, fz + dz)); // a factory's saw-tooth roof
  g.add(at(box(1.4, 2.7, 0.06, P.dark, 0), fx + 0.65, y0 + 1.35, fz + 1.21)); // door, clear of the wafer
  const sign = kit.canvasTex(256, 64, (c, w, h) => {
    c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
    c.font = '600 30px "IBM Plex Mono"'; c.fillStyle = P.ink; c.textAlign = 'center'; c.fillText('FAB  →', w / 2, 43);
  });
  g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.4), new THREE.MeshBasicMaterial({ map: sign, toneMapped: false })), fx + 0.65, y0 + 3.15, fz + 1.22));

  // the wafer on its pedestal
  const wx = 1.1, wz = -3.3;
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.9, 40), mat(P.bld2)); ped.castShadow = ped.receiveShadow = true;
  g.add(at(ped, wx, y0 + 0.45, wz));
  const waferTex = kit.canvasTex(512, 512, (c, w) => {
    const r = w / 2 - 4;
    c.save(); c.beginPath(); c.arc(w / 2, w / 2, r, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#e9e4d8'; c.fillRect(0, 0, w, w);
    c.strokeStyle = AC; c.lineWidth = 3;
    for (let x = 18; x < w; x += 54) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, w); c.stroke(); }
    for (let y = 30; y < w; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.restore();
    c.fillStyle = P.paper; c.beginPath(); c.arc(w / 2, w - 4, 12, 0, Math.PI * 2); c.fill();
  });
  const wafer = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.05, 64), [mat(0xcfc8b8), new THREE.MeshBasicMaterial({ map: waferTex, toneMapped: false }), mat(0xcfc8b8)]);
  wafer.castShadow = true;
  const holder = new THREE.Group(); holder.add(wafer); g.add(holder);

  const pose = u => {
    const m = ease(seg(u, 0.02, 0.32));
    mask.position.set(lx, houseTop + 1.9 - 1.9 * m + 0.03, lz);
    flash.material.opacity = u > 0.33 && u < 0.46 ? 0.85 * Math.sin(seg(u, 0.33, 0.46) * Math.PI) : 0;
    const r = ease(seg(u, 0.45, 0.75));
    holder.position.set(wx, y0 + 0.93 + 1.3 * r, wz);
    holder.rotation.x = 0.55 * r;               // tilts towards the camera as it rises
    wafer.rotation.y = ease(seg(u, 0.45, 1)) * Math.PI * 4;
  };
  const demo = createDemo(pose);
  return { group: g, height: houseTop + 1.0, playDemo: demo.playDemo, update: demo.update, reset: demo.reset };
}

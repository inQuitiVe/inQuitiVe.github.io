// ⑦ Tape-out: a lithography stage with its mask box, a wafer on a pedestal, a wafer carrier and the door to the
// fab. The wafer is the one the thought bubble draws: whole dies only, a notch, one die picked out. Demo: the
// photomask leaves its box and lowers into the stage, the exposure flashes, then the wafer rises and spins.
// (The first arrival then plays the finale.)
import { stageById } from '../../lib/content.js';
import { dies } from '../../lib/thought.js';
import { createDemo } from './demo.js';
import { plot, gable, fuse, signPlate, trim, traces, leads, fins, gold, put, tint, seg, ease, PLOT_Y } from './parts.js';

const W = 9, D = 7;
export const WAFER = { r: 100, pitch: 22, edge: 104 };   // the bubble's wafer: dies(r, pitch) on a disc of radius `edge`

export function build(kit) {
  const { THREE, P, box, at, mat } = kit;
  const A = kit.hex(stageById('tapeout').color), AC = kit.css(A);
  const g = new THREE.Group(), y0 = PLOT_Y, still = [plot(kit, W, D)];
  const band = (w, d, y, x, z) => { const t = trim(kit, w, d, y); t.position.x = x; t.position.z = z; return t; };

  // the lithography stage: body, lens column, mask housing
  const lx = -2.4, lz = -4.5, lw = 3.4, lh = 2.4, ld = 3.0, lf = lz + ld / 2;
  still.push(at(box(lw, lh, ld, P.bld), lx, y0 + lh / 2, lz), band(lw, ld, y0 + 0.1, lx, lz), band(lw, ld, y0 + lh - 0.1, lx, lz));
  for (let i = 0; i < 4; i++) still.push(at(box(1.0, 0.05, 0.03, P.bld2, 0), lx + 1.0, y0 + 0.45 + i * 0.13, lf + 0.01));   // vents
  for (const [x, c] of [[-1.35, 0x6fbf86], [-1.1, P.pad], [-0.85, P.bld2]]) still.push(at(box(0.13, 0.13, 0.05, c, 0.03), lx + x, y0 + 0.6, lf + 0.02));
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 1.6, 32), mat(P.bld2));
  still.push(at(col, lx, y0 + 3.2, lz));
  for (const y of [2.6, 3.8]) still.push(at(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 32), mat(P.roof)), lx, y0 + y, lz));
  const houseTop = y0 + 4.9;
  still.push(at(box(2.6, 0.9, 2.2, P.bld), lx, houseTop - 0.45, lz), band(2.6, 2.2, houseTop - 0.08, lx, lz));
  still.push(at(box(1.3, 0.04, 1.3, P.dark, 0), lx, houseTop + 0.01, lz));
  g.add(at(signPlate(kit, 'TAPE-OUT', A), lx - 0.3, y0 + 1.7, lf + 0.07));
  const flash = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ color: A, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  flash.rotation.x = -Math.PI / 2; g.add(at(flash, lx, y0 + lh + 0.02, lz + 1.0));

  // the mask box: the photomask waits in it, on a stand in front of the stage
  const mx = -3.5, mz = -1.9, mTop = y0 + 0.92;
  still.push(at(box(1.0, 0.7, 1.0, P.bld2, 0.04), mx, y0 + 0.35, mz), at(box(1.05, 0.16, 1.05, P.dark, 0.04), mx, y0 + 0.78, mz));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) still.push(at(box(0.07, 0.3, 0.07, P.metal, 0), mx + sx * 0.47, mTop + 0.08, mz + sz * 0.47));
  still.push(at(box(1.05, 0.05, 1.05, tint(A, 0.55), 0.02), mx, mTop + 0.25, mz), at(box(0.4, 0.07, 0.12, P.metal, 0.02), mx, mTop + 0.31, mz));
  const maskTex = kit.canvasTex(256, 256, (c, w) => {
    c.fillStyle = P.paper; c.fillRect(0, 0, w, w);
    c.strokeStyle = AC; c.lineWidth = 4; c.strokeRect(10, 10, w - 20, w - 20);
    c.fillStyle = AC;
    for (const [x, y, a, b] of [[34, 34, 80, 60], [130, 34, 92, 30], [130, 74, 40, 70], [184, 74, 38, 70], [34, 108, 80, 36], [34, 160, 188, 14], [34, 190, 60, 32], [110, 190, 112, 32]]) c.fillRect(x, y, a, b);
  });
  const MS = 0.9, frame = mat(P.bld2);
  const mask = new THREE.Mesh(new THREE.BoxGeometry(MS, 0.05, MS), [frame, frame, new THREE.MeshBasicMaterial({ map: maskTex, toneMapped: false }), frame, frame, frame]);
  mask.castShadow = true; g.add(mask);

  // the door to the fab
  const fx = 2.55, fz = -5.6, fw = 3.4, fh = 3.8, fd = 2.4, ff = fz + fd / 2;
  still.push(at(box(fw, fh, fd, P.bld), fx, y0 + fh / 2, fz), band(fw, fd, y0 + 0.1, fx, fz));
  still.push(at(box(fw + 0.2, 0.3, fd + 0.2, P.bld2), fx, y0 + fh + 0.15, fz));
  for (const dz of [-0.65, 0.65]) still.push(at(gable(kit, fw + 0.2, 1.3, 0.8, P.roof), fx, y0 + fh + 0.3, fz + dz)); // a factory's saw-tooth roof
  still.push(at(box(1.6, 2.8, 0.05, P.bld2, 0.03), fx + 0.65, y0 + 1.4, ff + 0.01), at(box(1.4, 2.66, 0.06, P.dark, 0), fx + 0.65, y0 + 1.35, ff + 0.03)); // door, clear of the wafer
  for (let i = 0; i < 5; i++) still.push(at(box(1.4, 0.03, 0.03, P.metal, 0), fx + 0.65, y0 + 0.45 + i * 0.5, ff + 0.07));
  for (let i = 0; i < 3; i++) still.push(at(box(0.5, 0.3, 0.05, 0x86a8c9, 0.02), fx - 1.2, y0 + 1.0 + i * 0.7, ff + 0.02));
  g.add(at(signPlate(kit, 'FAB', A), fx + 0.65, y0 + 3.3, ff + 0.07));

  // the wafer carrier, on its port beside the door: a box with a row of wafers showing at its front
  const cx = 3.75, cz = -2.7, ct = y0 + 0.6;
  still.push(at(box(1.15, 0.6, 1.15, P.bld2, 0.04), cx, y0 + 0.3, cz), at(box(0.95, 0.06, 0.95, P.dark, 0.02), cx, ct + 0.03, cz));
  still.push(at(box(0.9, 0.95, 0.9, tint(A, 0.6), 0.08), cx, ct + 0.06 + 0.475, cz), at(box(0.66, 0.72, 0.04, P.dark, 0.02), cx, ct + 0.54, cz + 0.45));
  for (let i = 0; i < 6; i++) still.push(at(box(0.58, 0.025, 0.03, 0xe9e4d8, 0), cx, ct + 0.28 + i * 0.1, cz + 0.475));
  still.push(at(box(0.5, 0.08, 0.5, P.metal, 0.03), cx, ct + 1.05, cz), at(box(0.2, 0.1, 0.2, P.metal, 0.02), cx, ct + 1.02, cz));

  // the wafer on its pedestal
  const wx = 1.1, wz = -3.3, R = 1.2;
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.9, 40), mat(P.bld2));
  still.push(at(ped, wx, y0 + 0.45, wz), at(new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.1, 40), mat(P.roof)), wx, y0 + 0.05, wz));
  g.add(fuse(kit, still));
  const DIES = dies(WAFER.r, WAFER.pitch);
  const waferTex = kit.canvasTex(512, 512, (c, w) => {
    const k = (w / 2 - 2) / WAFER.edge, p = WAFER.pitch * k, o = w / 2;
    c.fillStyle = '#e2e6eb'; c.fillRect(0, 0, w, w);
    for (const d of DIES) {
      const x = o + d.x * k - p / 2 + 2, y = o + d.y * k - p / 2 + 2, hot = d.x === WAFER.pitch * 1.5 && d.y === -WAFER.pitch / 2;
      c.fillStyle = hot ? AC : '#f3f1ea'; c.fillRect(x, y, p - 4, p - 4);
      c.strokeStyle = hot ? AC : 'rgba(42,46,51,0.55)'; c.lineWidth = 2; c.strokeRect(x, y, p - 4, p - 4);
    }
  });
  waferTex.repeat.set(1 / (2 * R), 1 / (2 * R)); waferTex.offset.set(0.5, 0.5);
  // the disc, with its notch towards the camera
  const n = 0.07, disc = new THREE.Shape();
  disc.absarc(0, 0, R, -Math.PI / 2 + n, Math.PI * 1.5 - n, false); disc.lineTo(0, -R + 0.11); disc.closePath();
  const geo = new THREE.ExtrudeGeometry(disc, { depth: 0.05, bevelEnabled: false, curveSegments: 64 });
  geo.translate(0, 0, -0.025); geo.rotateX(-Math.PI / 2);
  const wafer = new THREE.Mesh(geo, [new THREE.MeshBasicMaterial({ map: waferTex, toneMapped: false }), mat(0xcfc8b8)]);
  wafer.castShadow = true;
  const holder = new THREE.Group(); holder.add(wafer); g.add(holder);
  // what ties it into the die: leads at the stage's foot, and buses of traces from the mask box to the stage, from
  // the stage to the pedestal and from the pedestal to the carrier
  const bus = (i, pts) => pts.map(([x, z, dx = 0, dz = 0]) => [x + dx * i * 0.16, z + dz * i * 0.16]);
  g.add(gold(kit, [
    ...put(leads(kit, 3.0, 10), lx, y0, lf), ...put(leads(kit, 1.2, 4), fx - 0.9, y0, ff),
    ...traces(kit, [0, 1, 2].flatMap(i => [
      bus(i, [[mx + 0.7, mz, 0, 1], [lx + 0.3, mz, 1, 1], [lx + 0.3, lf + 0.3, 1, 0]]),
      bus(i, [[lx + 1.2, lf + 0.3, 1, 0], [lx + 1.2, -2.2, 1, -1], [wx - 0.2, -2.2, 1, -1]]),
      bus(i, [[wx + 1.25, wz + 0.4, 0, 1], [cx - 0.8, wz + 0.4, 0, 1]]),
    ])),
  ]));

  const up = houseTop + 0.9, inBox = [mx, mTop + 0.12, mz], inStage = [lx, houseTop + 0.03, lz];
  let masked = false, raised = false;
  const pose = u => {
    // out of its box, across, and down into the stage
    const lift = ease(seg(u, 0.02, 0.12)), across = ease(seg(u, 0.1, 0.24)), down = ease(seg(u, 0.22, 0.32));
    mask.position.set(inBox[0] + (inStage[0] - inBox[0]) * across, inBox[1] + (up - inBox[1]) * lift - (up - inStage[1]) * down, inBox[2] + (inStage[2] - inBox[2]) * across);
    masked = u >= 0.32;
    flash.material.opacity = u > 0.33 && u < 0.46 ? 0.85 * Math.sin(seg(u, 0.33, 0.46) * Math.PI) : 0;
    const r = ease(seg(u, 0.45, 0.75)); raised = r >= 1;
    holder.position.set(wx, y0 + 0.93 + 1.3 * r, wz);
    holder.rotation.x = 0.55 * r;               // tilts towards the camera as it rises
    wafer.rotation.y = ease(seg(u, 0.45, 1)) * Math.PI * 4;
  };
  const demo = createDemo(pose);
  const state = () => ({ dies: DIES.length, masked, wafer: raised ? 'up' : 'down' });
  return { group: g, height: houseTop + 1.0, playDemo: demo.playDemo, update: demo.update, reset: demo.reset, state };
}

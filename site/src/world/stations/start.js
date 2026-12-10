// Start station: a small welcome booth where the walk begins. It stands for About. Demo: the flag goes up the
// pole and the booth's window lights.
import { stageById } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, ownMat, tint, fuse, signPlate, trim, traces, leads, fins, gold, put, PLATE, seg, ease, PLOT_Y } from './parts.js';

const W = 5, D = 4;

export function build(kit) {
  const { THREE, P, box, at, mat } = kit;
  const A = kit.hex(stageById('start').color);
  const g = new THREE.Group(), y0 = PLOT_Y, still = [plot(kit, W, D)];
  const band = (w, d, y, x, z) => { const t = trim(kit, w, d, y); t.position.x = x; t.position.z = z; return t; };

  // the booth on the left: a counter under a window, and a flat roof that reaches forward over it as an awning
  const bx = -0.85, bz = -2.6, bw = 2.6, bh = 2.0, bd = 1.5, face = bz + bd / 2, roofY = y0 + bh;
  still.push(at(box(bw, bh, bd, P.bld, 0.06), bx, y0 + bh / 2, bz), band(bw, bd, y0 + 0.1, bx, bz), band(bw, bd, roofY - 0.1, bx, bz));
  still.push(at(box(bw + 0.4, 0.16, bd + 1.0, P.roof, 0.04), bx, roofY + 0.08, bz + 0.4));
  for (const s of [-1, 1]) still.push(at(box(0.08, 0.5, 0.08, P.bld2, 0.02), bx + s * (bw / 2 + 0.08), roofY - 0.25, face + 0.75), at(box(0.08, 0.08, 0.8, P.bld2, 0.02), bx + s * (bw / 2 + 0.08), roofY - 0.5, face + 0.38));
  still.push(at(box(2.1, 0.1, 0.44, P.bld2, 0.03), bx, y0 + 0.86, face + 0.15));                  // the counter
  still.push(at(box(2.0, 0.66, 0.06, P.bld2, 0.03), bx, y0 + 1.36, face + 0.01));                 // the window's frame
  still.push(at(box(1.3, 0.03, 0.7, tint(A, 0.5), 0), bx, y0 + 0.015, face + 0.75));              // a door mat
  still.push(...put(fins(kit, 1.3, 0.8, 0.2, 8), bx + 0.4, roofY + 0.16, bz - 0.15));
  // the flagpole and a letter box on the right: write to me
  const px = 1.55, pz = -2.8, ph = 3.6, mx = 1.6, mz = -1.0;
  still.push(at(box(0.6, 0.14, 0.6, P.bld2, 0.03), px, y0 + 0.07, pz), at(box(0.3, 0.12, 0.3, P.metal, 0.03), px, y0 + 0.2, pz));
  still.push(at(box(0.1, 0.8, 0.1, P.bld2, 0.02), mx, y0 + 0.4, mz));
  still.push(at(box(0.56, 0.36, 0.38, tint(A, 0.2), 0.08), mx, y0 + 0.96, mz), at(box(0.32, 0.03, 0.02, P.dark, 0), mx, y0 + 1.02, mz + 0.2));
  still.push(at(box(0.04, 0.2, 0.12, P.bad, 0.01), mx + 0.3, y0 + 1.08, mz));                     // its little flag
  // the name stands on the awning's front edge, where the camera can read it
  const ny = roofY + 0.16 + 0.12 + PLATE.h * 0.65, nz = face + 0.72;
  for (const s of [-1, 1]) still.push(at(box(0.07, 0.16, 0.07, P.bld2, 0.02), bx + s * 0.8, roofY + 0.22, nz - 0.05));
  const name = signPlate(kit, 'ABOUT ME', A); name.scale.setScalar(1.3); g.add(at(name, bx, ny, nz));
  g.add(fuse(kit, still));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, ph, 10), mat(P.metal));
  pole.castShadow = true;
  g.add(at(pole, px, y0 + ph / 2, pz));
  // what ties it into the die: leads at the booth's foot, and a bus of traces from the booth out to the letter box
  // and up to the flagpole
  const bus = (i, pts) => pts.map(([x, z, dx = 0, dz = 0]) => [x + dx * i * 0.16, z + dz * i * 0.16]);
  g.add(gold(kit, [
    ...put(leads(kit, 2.2, 7), bx, y0, face),
    ...traces(kit, [0, 1, 2].flatMap(i => [
      bus(i, [[bx + 0.7, face + 0.3, 1, 0], [bx + 0.7, mz + 0.1, 1, -1], [mx - 0.45, mz + 0.1, 0, -1]]),
    ])),
    ...traces(kit, [[[px, pz + 0.4], [px, mz - 0.5]]]),
  ]));

  // what the demo moves: the booth's window, and the flag
  const glass = ownMat(kit, tint(A, 0.72), { emissive: 0xffe9a8, emissiveIntensity: 0, roughness: 0.4 });
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.48, 0.04), glass), bx, y0 + 1.36, face + 0.04));
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.04), mat(A));
  flag.castShadow = true;
  g.add(flag);
  const low = y0 + 1.0, high = y0 + ph - 0.4;
  let raised = 0, lit = false;

  const pose = u => {
    raised = ease(seg(u, 0.05, 0.7));
    flag.position.set(px + 0.52, low + (high - low) * raised, pz);
    glass.emissiveIntensity = 0.85 * seg(u, 0.7, 0.9); lit = u >= 0.9;
  };
  const demo = createDemo(pose);
  const state = () => ({ flag: raised >= 1 ? 'up' : 'rising', lit });
  return { group: g, height: y0 + ph, playDemo: demo.playDemo, update: demo.update, reset: demo.reset, state };
}

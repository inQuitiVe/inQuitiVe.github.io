// Start station: a small welcome booth where the walk begins. It stands for About. Demo: the flag goes up the
// pole and the booth's window lights.
import { stageById } from '../../lib/content.js';
import { createDemo } from './demo.js';
import { plot, ownMat, tint, fuse, hip, seg, ease, PLOT_Y } from './parts.js';

const W = 5, D = 4;

export function build(kit) {
  const { THREE, P, box, at, mat, canvasTex } = kit;
  const A = kit.hex(stageById('start').color);
  const g = new THREE.Group();
  const y0 = PLOT_Y;

  // the booth on the left, the flagpole and a letter box on the right
  const bx = -0.8, bz = -2.3, bw = 2.4, bh = 1.9, bd = 1.6, face = bz + bd / 2;
  const still = [plot(kit, W, D)];
  still.push(at(box(bw, bh, bd, P.bld, 0.06), bx, y0 + bh / 2, bz));
  still.push(at(box(1.9, 0.1, 0.42, P.bld2, 0.03), bx, y0 + 0.82, face + 0.14));                 // the counter
  still.push(at(box(2.0, 0.1, 0.8, P.roof, 0.03), bx, y0 + 1.72, face + 0.32));                  // its awning
  still.push(at(box(1.3, 0.03, 0.7, tint(A, 0.5), 0), bx, y0 + 0.015, face + 0.75));             // a door mat
  const px = 1.5, pz = -2.7, ph = 3.5;
  still.push(at(box(0.5, 0.12, 0.5, P.bld2, 0.03), px, y0 + 0.06, pz));
  still.push(at(box(0.1, 0.8, 0.1, P.bld2, 0.02), 1.6, y0 + 0.4, -0.9));                         // the letter box: write to me
  still.push(at(box(0.52, 0.34, 0.36, mat(tint(A, 0.2)), 0.08), 1.6, y0 + 0.95, -0.9));
  still.push(at(box(0.3, 0.03, 0.02, P.dark, 0), 1.6, y0 + 1.0, -0.71));
  g.add(fuse(kit, still));
  const roof = hip(kit, bw + 0.5, bd + 0.5, 0.8, P.roof);
  g.add(at(roof, bx, y0 + bh, bz));
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, ph, 10), mat(P.metal));
  pole.castShadow = true;
  g.add(at(pole, px, y0 + ph / 2, pz));

  // the name board over the counter
  g.add(at(box(1.8, 0.5, 0.06, P.bld2, 0.02), bx, y0 + 2.0, face + 0.66));
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.4), new THREE.MeshStandardMaterial({
    map: canvasTex(340, 80, (c, w, h) => {
      c.fillStyle = P.paper; c.fillRect(0, 0, w, h);
      c.fillStyle = kit.css(A); c.fillRect(0, 0, 14, h);
      c.fillStyle = P.ink; c.font = '600 38px "IBM Plex Mono"'; c.textBaseline = 'middle';
      c.fillText('ABOUT ME', 34, h / 2 + 3);
    }), roughness: 0.95,
  }));
  g.add(at(board, bx, y0 + 2.0, face + 0.7));   // standing on the awning's front edge, where the camera can read it

  // what the demo moves: the booth's window, and the flag
  const glass = ownMat(kit, tint(A, 0.72), { emissive: 0xffe9a8, emissiveIntensity: 0, roughness: 0.4 });
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 0.04), glass), bx, y0 + 1.1, face + 0.02));
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.04), mat(A));
  flag.castShadow = true;
  g.add(flag);
  const low = y0 + 1.0, high = y0 + ph - 0.4;

  const pose = u => {
    flag.position.set(px + 0.52, low + (high - low) * ease(seg(u, 0.05, 0.7)), pz);
    glass.emissiveIntensity = 0.85 * seg(u, 0.7, 0.9);
  };
  const demo = createDemo(pose);
  return { group: g, height: y0 + ph, playDemo: demo.playDemo, update: demo.update, reset: demo.reset };
}

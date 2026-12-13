// Parts for modelling the small soft-toy figures (the gull on the sea lion's head, the residents): rounded pieces
// placed by hand and fused into a few meshes, their colours baked in. Everything here makes a mesh for kit.js's fuse.
import { THREE, mat, box } from './kit.js';

const UP = new THREE.Vector3(0, 1, 0);
const vec = p => new THREE.Vector3(p[0], p[1], p[2]);

// a ball of radius r, stretched; seg is how finely it is cut (the large, near parts are cut finer)
export const ball = (r, c, sx = 1, sy = 1, sz = 1, seg = 16) => {
  const b = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.7))), mat(c));
  b.scale.set(sx, sy, sz); return b;
};
export const big = (r, c, sx = 1, sy = 1, sz = 1) => ball(r, c, sx, sy, sz, 30);
export const cyl = (r0, r1, h, c, seg = 20) => new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat(c));
// the top of a ball, down to `angle` from its pole
export const dome = (r, c, angle, seg = 22) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, 12, 0, Math.PI * 2, 0, angle), mat(c));
export const ring = (R, r, c, arc = Math.PI * 2, seg = 24) => new THREE.Mesh(new THREE.TorusGeometry(R, r, 8, seg, arc), mat(c));
export const slab = (w, h, d, c, r = 0.012) => { const m = box(w, h, d, c, r); return m; };
export const put = (o, x, y, z) => { o.position.set(x, y, z); return o; };
export const tilt = (o, x, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
export const squash = (o, x, y, z) => { o.scale.set(x, y, z); return o; };

// a rod from a to b, r0 thick at a and r1 at b
export function rod(a, b, r0, r1, c, seg = 10) {
  const A = vec(a), d = vec(b).sub(A), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, d.length(), seg), mat(c));
  m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}
// a rounded limb from a to b: a stretched ball, r thick
export function lobe(a, b, r, c, seg = 14) {
  const A = vec(a), d = vec(b).sub(A), m = ball(1, c, r, d.length() / 2 + r * 0.5, r, seg);
  m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}
// a ring round the line from a to b, at `t` of the way along it
export function hoop(a, b, t, R, r, c) {
  const A = vec(a), d = vec(b).sub(A), m = ring(R, r, c, Math.PI * 2, 16);
  m.position.copy(A).addScaledVector(d, t); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize());
  return m;
}

// An eye: a white ball, a pupil on it looking (lx, ly) off straight ahead, and a point of light on the pupil. These
// go into a mesh of their own (gloss), so the eyes shine where the rest of a figure is matt.
export const WHITE = 0xfbfaf4, INK = 0x1d1f23;
export function eye(x, y, z, r, lx = 0, ly = 0, pupil = 0.4) {
  const d = new THREE.Vector3(lx, ly, 1).normalize(), at = k => [x + d.x * r * k, y + d.y * r * k, z + d.z * r * k];
  const p = at(0.8), s = at(0.98);
  return [put(ball(r, WHITE, 1, 1, 1, 22), x, y, z), put(ball(r * pupil, INK, 1, 1, 1, 14), ...p), put(ball(r * 0.13, WHITE, 1, 1, 1, 8), s[0] + r * 0.14, s[1] + r * 0.16, s[2] + r * 0.04)];
}
export const gloss = () => mat(0xffffff, { vertexColors: true, roughness: 0.18 });

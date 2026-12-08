// Shared 3D building blocks for the gallery-model look.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };

export const P = {
  bg: 0xebe8e2, ground: 0xe6e2da, floor: 0xf2f0eb, floorLine: 0xc9c3b8,
  road: 0xdcd8cf, roadEdge: 0xffffff, roadDash: 0xbab3a6,
  bld: 0xf7f5f0, bld2: 0xe4e0d7, dark: 0x3b3f43, metal: 0xc4bfb5, pad: 0xd3c9ad,
  person: 0xf5f3ee, personDark: 0x6a6e72, bad: 0xe5484d,
  ink: '#2a2e33', paper: '#fbfaf7', faint: 'rgba(42,46,51,0.08)',
};

export const hex = c => (typeof c === 'number' ? c : parseInt(c.slice(1), 16));
export const css = c => (typeof c === 'string' ? c : `#${c.toString(16).padStart(6, '0')}`);

const mats = new Map();
export function mat(color, o = {}) {
  const key = `${hex(color)}|${JSON.stringify(o)}`;
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color: hex(color), roughness: 0.93, metalness: 0, ...o }));
  return mats.get(key);
}

export function box(w, h, d, m, r = 0.09) {
  const rr = Math.min(r, w / 2.2, h / 2.2, d / 2.2);
  const geo = rr > 0.005 ? new RoundedBoxGeometry(w, h, d, 2, rr) : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, typeof m === 'object' && m.isMaterial ? m : mat(m));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function at(o, x, y, z) { o.position.set(x, y, z); return o; }

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Deterministic pseudo-random numbers so the die looks the same on every visit.
export function rng(seed = 5) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

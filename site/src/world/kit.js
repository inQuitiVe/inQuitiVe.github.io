// Shared 3D building blocks and the palette: a small town built on a silicon die, in Morandi colours: every hue
// is greyed and mid-toned, so the stages still differ in colour but none of them shouts.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };

export const P = {
  bg: 0xe8e0d3, ground: 0xe9e9e8,                                   // the warm table the package lies on
  floor: 0x6f9c80, floorLine: 0x567f67, board: 0x626a7c,            // the die's ground (a board green), its pad openings, the package
  gold: 0xdcbc68,                                                   // pads, bond wires, plating
  // the road is the die's widest trace: brass, with a darker edge and a row of vias down its middle; the channel
  // the project lanes run in is a paler tone of the ground
  road: 0xdccb98, roadEdge: 0xb7984a, roadVia: 0xb7984a, walk: 0xb7cfba,
  // bld / bld2 / roof / plot are the neutral wall, trim, roof and lot; each station gets its own set from its
  // stage colour (stations/index.js). neutral stays the same everywhere.
  bld: 0xf7f2e9, bld2: 0xe5dccd, roof: 0xd3c9b8, plot: 0xf4eddf, neutral: 0xede6d9, dark: 0x4a4744, metal: 0xcdd0d1, pad: 0xdcbc68, bad: 0xc9605c,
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

// One mesh from many still parts: each part's place and colour are baked into a single geometry, so a bench of
// twenty boxes costs one draw. Parts are meshes placed directly (not inside groups); textures are not carried over.
// Without a material the parts keep their own colours; with one, they all take it.
export function fuse(parts, material = mat(0xffffff, { vertexColors: true })) {
  const pos = [], nor = [], col = [], v = new THREE.Vector3(), n3 = new THREE.Matrix3();
  for (const m of parts) {
    m.updateMatrix(); n3.getNormalMatrix(m.matrix);
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, p = g.attributes.position, n = g.attributes.normal;
    const { r, g: gr, b } = m.material.color;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrix); pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z);
      col.push(r, gr, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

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

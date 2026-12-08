// Pieces the stations share: the plot slab, the tool pedestal, own materials for parts that animate, easing,
// and fuse() for turning many still parts into one mesh.
export const clamp01 = v => Math.min(1, Math.max(0, v));
export const seg = (u, a, b) => clamp01((u - a) / (b - a));
export const ease = u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

// Accent mixed towards white by k (0 = accent, 1 = white).
export function tint(color, k) {
  const c = typeof color === 'number' ? color : parseInt(color.slice(1), 16);
  const ch = s => Math.round(((c >> s) & 255) * (1 - k) + 255 * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

// A material of its own, so an animation can change it without touching other meshes.
export function ownMat(kit, color, o = {}) {
  return new kit.THREE.MeshStandardMaterial({ color: kit.hex(color), roughness: 0.9, metalness: 0, ...o });
}

// A pitched roof standing on y = 0, ridge along x, centred on the origin.
export function gable(kit, w, d, h, color) {
  const s = new kit.THREE.Shape();
  s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
  const geo = new kit.THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  geo.translate(0, 0, -w / 2); geo.rotateY(Math.PI / 2);
  const m = new kit.THREE.Mesh(geo, kit.mat(color));
  m.castShadow = m.receiveShadow = true;
  return m;
}

// A four-sided pointed roof on a w × d base, standing on y = 0.
export function hip(kit, w, d, h, color) {
  const geo = new kit.THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1);
  geo.rotateY(Math.PI / 4); geo.translate(0, 0.5, 0);
  const m = new kit.THREE.Mesh(geo, kit.mat(color, { flatShading: true }));
  m.scale.set(w, h, d);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// A row of n small windows on a wall that faces +z, centred on (x, y) at depth z: white frames, blue glass,
// every other one lit.
export function windows(kit, n, x, y, z, { w = 0.55, h = 0.62, gap = 0.5 } = {}) {
  const g = new kit.THREE.Group();
  const lit = new kit.THREE.MeshBasicMaterial({ color: 0xffe9a8, toneMapped: false }), glass = kit.mat(0x86a8c9, { roughness: 0.3 });
  for (let i = 0; i < n; i++) {
    const wx = x + (i - (n - 1) / 2) * (w + gap);
    g.add(kit.at(kit.box(w + 0.14, h + 0.14, 0.05, 0xffffff, 0.02), wx, y, z));
    g.add(kit.at(new kit.THREE.Mesh(new kit.THREE.BoxGeometry(w, h, 0.03), i % 2 ? lit : glass), wx, y, z + 0.025));
  }
  return g;
}

// One mesh from many still parts (see kit.js).
export const fuse = (kit, parts) => kit.fuse(parts);

export const PLOT_Y = 0.14;
export function plot(kit, w, d) {
  const s = kit.box(w, PLOT_Y, d, kit.P.plot, 0.05);
  s.position.set(0, PLOT_Y / 2, -d / 2);
  s.castShadow = false;
  return s;
}

// The small stand beside a building that shows one model per tool built for this stage, in the stage colour.
export function pedestal(kit, accent, n, x, z) {
  const g = new kit.THREE.Group();
  const w = 0.5 + n * 0.36;
  g.add(kit.at(kit.box(w, 0.8, 0.8, kit.P.bld2), 0, PLOT_Y + 0.4, 0));
  for (let i = 0; i < n; i++) {
    const h = 0.22 + 0.14 * ((i + 1) % 2);
    g.add(kit.at(kit.box(0.24, h, 0.24, kit.mat(accent), 0.04), (i - (n - 1) / 2) * 0.36, PLOT_Y + 0.8 + h / 2, 0));
  }
  g.position.set(x, 0, z);
  g.userData.tools = n;
  return g;
}

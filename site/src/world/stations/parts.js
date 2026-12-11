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

// A flat picture that faces +z: whiteboards, monitors and boards are all one of these. draw(g, w, h) paints it,
// px canvas pixels to the unit.
export function screen(kit, w, h, draw, px = 256) {
  const W = Math.round(w * px), H = Math.round(h * px);
  return new kit.THREE.Mesh(new kit.THREE.PlaneGeometry(w, h), new kit.THREE.MeshBasicMaterial({ map: kit.canvasTex(W, H, g => draw(g, W, H)), toneMapped: false }));
}

// Accent mixed towards ink by k (0 = accent, 1 = ink): the deep tone of a stage's colour.
export function shade(color, k) {
  const c = typeof color === 'number' ? color : parseInt(color.slice(1), 16), ink = 0x2a2e33;
  const ch = s => Math.round(((c >> s) & 255) * (1 - k) + ((ink >> s) & 255) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

// Every station's name plate, marked the way a chip's package is: the stage's short name in pale, widely spaced
// capitals on the stage's deep tone, a dot at pin 1, a fine line round the edge, and three gold leads at each end.
// All plates are one size; the lettering shrinks until the name fits.
export const PLATE = { w: 1.9, h: 0.56 };
export function signPlate(kit, text, accent) {
  const bw = PLATE.w - 0.2, deep = shade(accent, 0.5), pale = '#f7f2e8';
  const face = screen(kit, bw - 0.06, PLATE.h - 0.06, (g, w, h) => {
    g.fillStyle = kit.css(deep); g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(247,242,232,0.4)'; g.lineWidth = 2.5; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = kit.css(tint(accent, 0.35)); g.beginPath(); g.arc(30, 30, 7, 0, Math.PI * 2); g.fill();
    g.fillStyle = pale; g.textAlign = 'left'; g.textBaseline = 'middle';
    const chars = [...text], room = w - 92;
    let size = Math.round(h * 0.56), track, widths, total;
    do {
      g.font = `600 ${size}px "IBM Plex Sans", "IBM Plex Mono", sans-serif`; track = size * 0.2;
      widths = chars.map(ch => g.measureText(ch).width); total = widths.reduce((n, v) => n + v, 0) + track * (chars.length - 1);
      size -= 2;
    } while (total > room && size > 14);
    let x = (w - total) / 2;
    chars.forEach((ch, i) => { g.fillText(ch, x, h / 2 + size * 0.05); x += widths[i] + track; });
  });
  const parts = [kit.at(kit.box(bw, PLATE.h, 0.08, deep, 0.03), 0, 0, -0.045)];
  for (const sx of [-1, 1]) for (const y of [-0.16, 0, 0.16]) parts.push(kit.at(kit.box(0.14, 0.07, 0.05, kit.P.pad, 0), sx * (bw / 2 + 0.05), y, -0.05));
  face.add(kit.fuse(parts));
  return face;
}

// The band that finishes a wall of a w × d block: at its foot (a skirting) or under its roof (an eave). It comes
// centred on the origin at height y; the caller moves it to the block.
export function trim(kit, w, d, y, color = kit.P.bld2) {
  return kit.at(kit.box(w + 0.14, 0.16, d + 0.14, color, 0.03), 0, y, 0);
}

// --- what a building is finished with, so that it belongs on a die ---------------------------------------------------
// An inlaid line round a w × d lot, a little in from its edge. Parts, in the lot's own frame.
export function plotEdge(kit, w, d, color = kit.P.bld2) {
  const { box, at } = kit, y = PLOT_Y + 0.005, i = 0.2, t = 0.07, out = [];
  for (const z of [-i, -d + i]) out.push(at(box(w - 2 * i, 0.02, t, color, 0), 0, y, z));
  for (const s of [-1, 1]) out.push(at(box(t, 0.02, d - 2 * i, color, 0), s * (w / 2 - i), y, -d / 2));
  return out;
}
// The lot's leads: gold feet all round it, as round a package. Parts, in the lot's own frame; fuse them with gold().
export function plotLeads(kit, w, d) {
  const { box, at, P } = kit, out = [];
  for (let n = Math.floor(w / 0.6), k = 0; k < n; k++) for (const z of [0.12, -d - 0.12]) out.push(at(box(0.3, 0.1, 0.42, P.pad, 0), -w / 2 + w * (k + 0.5) / n, 0.05, z));
  for (let n = Math.floor(d / 0.6), k = 0; k < n; k++) for (const s of [-1, 1]) out.push(at(box(0.42, 0.1, 0.3, P.pad, 0), s * (w / 2 + 0.12), 0.05, -d * (k + 0.5) / n));
  return out;
}
// The lot's silkscreen: a white outline printed on the board round the leads, and the dot that marks pin 1.
export function plotSilk(kit, w, d, o = 0.44, t = 0.06, h = 0.1) {
  const { box, at } = kit, c = 0xeef3ec, out = [];
  for (const z of [o, -d - o]) out.push(at(box(w + 2 * o + t, h, t, c, 0), 0, h / 2, z));
  for (const s of [-1, 1]) out.push(at(box(t, h, d + 2 * o, c, 0), s * (w / 2 + o), h / 2, -d / 2));
  out.push(at(box(0.24, h, 0.24, c, 0), -w / 2 - o - 0.3, h / 2, o - 0.12));
  return out;
}
// Traces on the lot: each path is a run of [x, z] points, drawn as a flat gold line that ends in a via.
export function traces(kit, paths, y = PLOT_Y + 0.012, w = 0.07) {
  const out = [];
  for (const pts of paths) {
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], m = kit.box(Math.hypot(bx - ax, bz - az) + w, 0.02, w, kit.P.pad, 0);
      m.rotation.y = Math.atan2(-(bz - az), bx - ax);
      out.push(kit.at(m, (ax + bx) / 2, y, (az + bz) / 2));
    }
    out.push(kit.at(new kit.THREE.Mesh(new kit.THREE.CylinderGeometry(0.12, 0.12, 0.03, 14), kit.mat(kit.P.pad)), ...[pts.at(-1)[0], y + 0.004, pts.at(-1)[1]]));
  }
  return out;
}
// A row of n leads along x, len long, sticking out towards +z from a wall's foot. Parts about the row's middle.
export function leads(kit, len, n) {
  return Array.from({ length: n }, (_, k) => kit.at(kit.box(0.12, 0.07, 0.2, kit.P.pad, 0), -len / 2 + len * (k + 0.5) / n, 0.035, 0.1));
}
// A heat sink for a roof: a plate w × d with n fins h tall across it. Parts about its middle, standing on y = 0.
export function fins(kit, w, d, h, n, color = kit.P.metal) {
  const out = [kit.at(kit.box(w, 0.06, d, color, 0), 0, 0.03, 0)];
  for (let k = 0; k < n; k++) out.push(kit.at(kit.box(0.05, h, d - 0.12, color, 0), -w / 2 + 0.09 + (w - 0.18) * k / (n - 1), 0.06 + h / 2, 0));
  return out;
}
// All of a station's gold in one mesh, with the sheen the die's pads have.
export const gold = (kit, parts) => { const m = kit.fuse(parts, kit.mat(kit.P.pad, { roughness: 0.5, metalness: 0.3 })); m.castShadow = false; return m; };
// Parts moved together: put(parts, x, y, z) shifts each and returns them.
export const put = (parts, x, y, z) => parts.map(p => { p.position.x += x; p.position.y += y; p.position.z += z; return p; });
